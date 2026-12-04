//go:build !darwin || !cgo

package main

import "fmt"

func prepareRaster(source, destination string, monochrome bool) error {
	return fmt.Errorf("asset import requires macOS with CGO enabled")
}
func fontInfo(path string, activate bool) (map[string]any, error) {
	return nil, fmt.Errorf("font activation requires macOS with CGO enabled")
}
