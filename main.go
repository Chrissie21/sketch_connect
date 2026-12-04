package main

import (
	"context"
	"embed"
	"encoding/json"
	"flag"
	"fmt"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"time"
)

//go:embed plugin/PrototypeBridge.sketchplugin
var assets embed.FS

func main() {
	if err := run(os.Args[1:]); err != nil {
		data, _ := json.Marshal(map[string]any{"ok": false, "error": err.Error()})
		fmt.Println(string(data))
		os.Exit(1)
	}
}

func run(args []string) error {
	if len(args) == 0 || args[0] == "help" || args[0] == "--help" {
		fmt.Println("Usage: sketch-connect <doctor|inspect|demo|apply|validate|prepare|cleanup-tests> [--file spec.json] [--document ID | --new-document] [--no-export] [--app /Applications/Sketch.app] [--output artifacts/demo] [--timeout 60s]")
		return nil
	}
	operation := args[0]
	if operation != "doctor" && operation != "inspect" && operation != "demo" && operation != "apply" && operation != "validate" && operation != "prepare" && operation != "cleanup-tests" {
		return fmt.Errorf("unknown operation %q", operation)
	}
	flags := flag.NewFlagSet(operation, flag.ContinueOnError)
	app := flags.String("app", "/Applications/Sketch.app", "Sketch application path")
	output := flags.String("output", "artifacts/demo", "demo PNG output directory")
	timeout := flags.Duration("timeout", 60*time.Second, "execution timeout")
	specFile := flags.String("file", "", "batch specification JSON")
	documentID := flags.String("document", "", "explicit open document ID to reuse")
	newDocument := flags.Bool("new-document", false, "explicitly create one new design document")
	noExport := flags.Bool("no-export", false, "apply without rendering PNG previews")
	if err := flags.Parse(args[1:]); err != nil {
		return err
	}
	if flags.NArg() != 0 {
		return fmt.Errorf("unexpected positional arguments")
	}
	if *timeout <= 0 {
		return fmt.Errorf("timeout must be positive")
	}
	if *newDocument && *documentID != "" {
		return fmt.Errorf("choose --document or --new-document, not both")
	}
	if (operation == "apply" || operation == "demo") && *documentID == "" && !*newDocument {
		return fmt.Errorf("%s requires --document ID to reuse a design, or explicit --new-document to create one", operation)
	}
	if operation == "demo" && *documentID != "" {
		return fmt.Errorf("demo always creates a new document; use apply to update existing designs")
	}
	var spec any
	if operation == "apply" || operation == "validate" || operation == "prepare" {
		if *specFile == "" {
			return fmt.Errorf("--file is required for %s", operation)
		}
		data, err := os.ReadFile(*specFile)
		if err != nil {
			return err
		}
		if err := json.Unmarshal(data, &spec); err != nil {
			return fmt.Errorf("invalid specification JSON: %w", err)
		}
	}
	if operation == "prepare" {
		outputPath, err := filepath.Abs(*output)
		if err != nil {
			return err
		}
		report, err := prepareSpecAssets(spec, *specFile, filepath.Join(outputPath, ".assets"), false)
		if err != nil {
			return err
		}
		return json.NewEncoder(os.Stdout).Encode(map[string]any{"ok": true, "operation": "prepare", "data": map[string]any{"spec": spec, "assets": report, "sketchInvoked": false}})
	}
	tool := filepath.Join(*app, "Contents/Resources/sketchtool/bin/sketchtool")
	if _, err := os.Stat(tool); err != nil {
		return fmt.Errorf("Sketch CLI unavailable: %w", err)
	}
	dir, err := os.MkdirTemp("", "sketch-connect-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(dir)
	const root = "plugin/PrototypeBridge.sketchplugin"
	err = fs.WalkDir(assets, root, func(path string, entry fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		relative, err := filepath.Rel("plugin", path)
		if err != nil {
			return err
		}
		destination := filepath.Join(dir, relative)
		if entry.IsDir() {
			return os.MkdirAll(destination, 0700)
		}
		data, err := assets.ReadFile(path)
		if err != nil {
			return err
		}
		return os.WriteFile(destination, data, 0600)
	})
	if err != nil {
		return err
	}
	absoluteOutput, err := filepath.Abs(*output)
	if err != nil {
		return err
	}
	if operation == "demo" || operation == "apply" {
		if err := os.MkdirAll(absoluteOutput, 0755); err != nil {
			return err
		}
	}
	var assetReport []map[string]any
	if operation == "apply" || operation == "validate" {
		assetReport, err = prepareSpecAssets(spec, *specFile, filepath.Join(absoluteOutput, ".assets"), true)
		if err != nil {
			return err
		}
	}
	resultPath := filepath.Join(dir, "result.json")
	specJSON, err := json.Marshal(spec)
	if err != nil {
		return err
	}
	specPath := filepath.Join(dir, "request-spec.json")
	if err := os.WriteFile(specPath, specJSON, 0600); err != nil {
		return err
	}
	exportMode := "included"
	if *noExport {
		exportMode = "none"
	}
	payload, err := json.Marshal(map[string]any{"operation": operation, "resultPath": resultPath, "output": absoluteOutput, "specPath": specPath, "documentId": *documentID, "exportMode": exportMode})
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(context.Background(), *timeout)
	defer cancel()
	cmd := exec.CommandContext(ctx, tool, "run", filepath.Join(dir, "PrototypeBridge.sketchplugin"), "dispatch", "--context="+string(payload), "--without-activating=YES")
	logs, commandErr := cmd.CombinedOutput()
	if ctx.Err() != nil {
		return fmt.Errorf("Sketch timed out; an in-app operation may still be running: %w", ctx.Err())
	}
	if commandErr != nil {
		return fmt.Errorf("Sketch execution failed: %w; %s", commandErr, logs)
	}
	data, err := os.ReadFile(resultPath)
	if err != nil {
		return fmt.Errorf("plugin returned no result; check Sketch for a prompt or execution restriction: %w; %s", err, logs)
	}
	var response struct {
		OK    bool   `json:"ok"`
		Error string `json:"error"`
	}
	if err := json.Unmarshal(data, &response); err != nil {
		return fmt.Errorf("invalid plugin response: %w", err)
	}
	if !response.OK {
		return fmt.Errorf("plugin: %s", response.Error)
	}
	var full map[string]any
	if err := json.Unmarshal(data, &full); err != nil {
		return err
	}
	if assetReport != nil {
		full["assets"] = assetReport
	}
	return json.NewEncoder(os.Stdout).Encode(full)
}
