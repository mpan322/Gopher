package main

import (
	"bytes"
	"net/http"
	"os/exec"
	"strings"
	"github.com/gin-gonic/gin"
)

func HandleFilters(c *gin.Context) {
	cmd := exec.Command("docker", "exec", "trace-container", "cat", "/sys/kernel/tracing/available_filter_functions")

	var out bytes.Buffer
	cmd.Stdout = &out
	cmd.Stderr = &out

	if err := cmd.Run(); err != nil {
		c.String(http.StatusInternalServerError, "failed to execute command: %v\n%s", err, out.String())
		return
	}

	raw := strings.TrimSpace(out.String())
	lines := strings.FieldsFunc(raw, func(r rune) bool {
		return r == '\n' || r == '\r'
	})

	c.JSON(http.StatusOK, lines)
}
