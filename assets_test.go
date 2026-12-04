package main

import (
	"image"
	"image/color"
	"image/png"
	"os"
	"path/filepath"
	"runtime"
	"testing"
)

func TestAssetPreparationPreservesAlphaAndCachesMonochrome(t *testing.T) {
	if runtime.GOOS != "darwin" {
		t.Skip("macOS native image conversion")
	}
	dir := t.TempDir()
	source := filepath.Join(dir, "input.png")
	imageData := image.NewNRGBA(image.Rect(0, 0, 2, 1))
	imageData.SetNRGBA(0, 0, color.NRGBA{R: 230, G: 30, B: 90, A: 96})
	imageData.SetNRGBA(1, 0, color.NRGBA{R: 10, G: 180, B: 40, A: 255})
	file, err := os.Create(source)
	if err != nil {
		t.Fatal(err)
	}
	if err := png.Encode(file, imageData); err != nil {
		t.Fatal(err)
	}
	file.Close()
	spec := map[string]any{"assets": map[string]any{"art": map[string]any{"path": "input.png", "monochrome": true}}}
	report, err := prepareSpecAssets(spec, filepath.Join(dir, "spec.json"), filepath.Join(dir, "cache"), false)
	if err != nil {
		t.Fatal(err)
	}
	path := report[0]["prepared"].(string)
	f, err := os.Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	decoded, err := png.Decode(f)
	if err != nil {
		t.Fatal(err)
	}
	if decoded.Bounds().Dx() != 2 || decoded.Bounds().Dy() != 1 {
		t.Fatal("dimensions changed")
	}
	r, g, b, a := decoded.At(0, 0).RGBA()
	if r != g || g != b {
		t.Fatalf("expected monochrome, got %d %d %d", r, g, b)
	}
	if a/257 != 96 {
		t.Fatalf("alpha changed: %d", a/257)
	}
	before, err := os.Stat(path)
	if err != nil {
		t.Fatal(err)
	}
	second := map[string]any{"assets": map[string]any{"art": map[string]any{"path": "input.png", "monochrome": true}}}
	if _, err := prepareSpecAssets(second, filepath.Join(dir, "spec.json"), filepath.Join(dir, "cache"), false); err != nil {
		t.Fatal(err)
	}
	after, err := os.Stat(path)
	if err != nil {
		t.Fatal(err)
	}
	if !before.ModTime().Equal(after.ModTime()) {
		t.Fatal("cached conversion unnecessarily rewritten")
	}
}

func TestInvalidAssetsFailBeforeSketch(t *testing.T) {
	dir := t.TempDir()
	for _, assets := range []any{true, map[string]any{"bad": map[string]any{"path": "missing.png"}}, map[string]any{"bad": map[string]any{"path": "anything.png", "typo": true}}} {
		if _, err := prepareSpecAssets(map[string]any{"assets": assets}, filepath.Join(dir, "spec.json"), dir, false); err == nil {
			t.Fatal("invalid asset accepted")
		}
	}
}
