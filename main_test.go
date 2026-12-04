package main

import (
	"strings"
	"testing"
)

func TestDocumentCreationRequiresExplicitChoice(t *testing.T) {
	for _, args := range [][]string{{"apply", "--file", "not-read.json"}, {"demo"}, {"apply", "--new-document", "--document", "existing"}, {"demo", "--document", "existing"}} {
		err := run(args)
		if err == nil || (!strings.Contains(err.Error(), "document") && !strings.Contains(err.Error(), "design")) {
			t.Fatalf("expected document-choice error for %v, got %v", args, err)
		}
	}
}
