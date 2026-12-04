package main

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

// Resolve source paths relative to the spec. Cache technical conversions by content,
// preserving originals and avoiding repeated image conversion during design updates.
func prepareSpecAssets(spec any, specFile, cache string, activateFonts bool) ([]map[string]any, error) {
	root, ok := spec.(map[string]any)
	if !ok {
		return nil, fmt.Errorf("spec must be an object")
	}
	base, err := filepath.Abs(filepath.Dir(specFile))
	if err != nil {
		return nil, err
	}
	resolve := func(path string) string {
		if filepath.IsAbs(path) {
			return path
		}
		return filepath.Join(base, path)
	}
	var report []map[string]any
	if raw, exists := root["assets"]; exists {
		assets, ok := raw.(map[string]any)
		if !ok {
			return nil, fmt.Errorf("assets must be an object")
		}
		for id, raw := range assets {
			asset, ok := raw.(map[string]any)
			if !ok {
				return nil, fmt.Errorf("asset %s must be an object", id)
			}
			for key := range asset {
				if key != "path" && key != "monochrome" {
					return nil, fmt.Errorf("unknown asset property: %s", key)
				}
			}
			path, ok := asset["path"].(string)
			if !ok || path == "" {
				return nil, fmt.Errorf("asset %s needs path", id)
			}
			mono := false
			if raw, exists := asset["monochrome"]; exists {
				var valid bool
				mono, valid = raw.(bool)
				if !valid {
					return nil, fmt.Errorf("monochrome must be boolean")
				}
			}
			source := resolve(path)
			stat, err := os.Stat(source)
			if err != nil {
				return nil, err
			}
			if !stat.Mode().IsRegular() || stat.Size() > 32<<20 {
				return nil, fmt.Errorf("asset must be a regular file no larger than 32 MiB: %s", source)
			}
			data, err := os.ReadFile(source)
			if err != nil {
				return nil, err
			}
			ext := strings.ToLower(filepath.Ext(source))
			if ext != ".svg" && ext != ".png" && ext != ".webp" && ext != ".jpg" && ext != ".jpeg" {
				return nil, fmt.Errorf("unsupported asset format %s", ext)
			}
			if ext == ".svg" && mono {
				return nil, fmt.Errorf("SVG monochrome conversion is not supported; supply monochrome vectors")
			}
			digest := sha256.New()
			digest.Write([]byte(fmt.Sprintf("asset-v1-%t-", mono)))
			digest.Write(data)
			hash := hex.EncodeToString(digest.Sum(nil))
			if ext != ".svg" {
				ext = ".png"
			}
			prepared := filepath.Join(cache, hash+ext)
			if err := os.MkdirAll(cache, 0755); err != nil {
				return nil, err
			}
			if _, err := os.Stat(prepared); os.IsNotExist(err) {
				if ext == ".svg" {
					err = os.WriteFile(prepared, data, 0644)
				} else {
					err = prepareRaster(source, prepared, mono)
				}
				if err != nil {
					return nil, fmt.Errorf("asset %s: %w", id, err)
				}
			} else if err != nil {
				return nil, err
			}
			asset["path"] = prepared
			asset["monochrome"] = false
			report = append(report, map[string]any{"id": id, "source": source, "prepared": prepared, "monochrome": mono})
		}
	}
	if raw, exists := root["fonts"]; exists {
		fonts, ok := raw.([]any)
		if !ok {
			return nil, fmt.Errorf("fonts must be an array of local font paths")
		}
		for _, raw := range fonts {
			path, ok := raw.(string)
			if !ok || path == "" {
				return nil, fmt.Errorf("font path must be a nonempty string")
			}
			path = resolve(path)
			stat, err := os.Stat(path)
			if err != nil {
				return nil, err
			}
			if !stat.Mode().IsRegular() || stat.Size() > 16<<20 {
				return nil, fmt.Errorf("invalid font file")
			}
			info, err := fontInfo(path, activateFonts)
			if err != nil {
				return nil, err
			}
			info["source"] = path
			info["kind"] = "font"
			report = append(report, info)
		}
	}
	return report, nil
}
