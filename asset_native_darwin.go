//go:build darwin && cgo

package main

/*
#cgo LDFLAGS: -framework AppKit -framework CoreImage -framework CoreText -framework ImageIO
#include <stdlib.h>
char *SCPrepareImage(const char *source, const char *destination, int monochrome);
char *SCFontInfo(const char *path, int activate);
*/
import "C"
import (
	"encoding/json"
	"fmt"
	"unsafe"
)

func prepareRaster(source, destination string, monochrome bool) error {
	s, d := C.CString(source), C.CString(destination)
	defer C.free(unsafe.Pointer(s))
	defer C.free(unsafe.Pointer(d))
	mono := C.int(0)
	if monochrome {
		mono = 1
	}
	result := C.SCPrepareImage(s, d, mono)
	if result == nil {
		return nil
	}
	defer C.free(unsafe.Pointer(result))
	return fmt.Errorf("asset conversion: %s", C.GoString(result))
}

func fontInfo(path string, activate bool) (map[string]any, error) {
	p := C.CString(path)
	defer C.free(unsafe.Pointer(p))
	active := C.int(0)
	if activate {
		active = 1
	}
	result := C.SCFontInfo(p, active)
	if result == nil {
		return nil, fmt.Errorf("cannot inspect font %s", path)
	}
	defer C.free(unsafe.Pointer(result))
	var info map[string]any
	if err := json.Unmarshal([]byte(C.GoString(result)), &info); err != nil {
		return nil, err
	}
	if err, ok := info["error"].(string); ok {
		return nil, fmt.Errorf("font: %s", err)
	}
	return info, nil
}
