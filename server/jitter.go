package main

import (
	"fmt"
	"os/exec"
	"regexp"
	"strings"
	"strconv"
	"github.com/gin-gonic/gin"
)
func HandleJitter(c *gin.Context) {
	cmd := exec.Command("docker", "exec", "trace-container",
		"cyclictest", "-Sp90", "-i1000", "-l10000")

	output, err := cmd.CombinedOutput()
	if err != nil {
		c.JSON(500, gin.H{"error": fmt.Sprintf("failed to execute command: %v", err)})
		return
	}

	outStr := string(output)
	reAnsi := regexp.MustCompile(`\x1B\[[0-9;]*[A-Za-z]`)
	outStr = reAnsi.ReplaceAllString(outStr, "")

	lines := strings.Split(outStr, "\n")
	reLine := regexp.MustCompile(`T:\s*(\d+).*Min:\s*(\d+).*Avg:\s*(\d+).*Max:\s*(\d+)`)

	var blocks [][]string
	var current []string

	for _, line := range lines {
		line = strings.TrimSpace(line)
		if reLine.MatchString(line) {
			current = append(current, line)
		} else if len(current) > 0 {
			blocks = append(blocks, current)
			current = nil
		}
	}
	if len(current) > 0 {
		blocks = append(blocks, current)
	}

	if len(blocks) == 0 {
		c.JSON(200, gin.H{"summary": []any{}, "message": "No jitter data found"})
		return
	}

	lastBlock := blocks[len(blocks)-1]

	type ThreadStat struct {
		Thread int `json:"thread"`
		Min    int `json:"min"`
		Avg    int `json:"avg"`
		Max    int `json:"max"`
	}

	var summary []ThreadStat
	for _, line := range lastBlock {
		if m := reLine.FindStringSubmatch(line); m != nil {
			thread, _ := strconv.Atoi(m[1])
			min, _ := strconv.Atoi(m[2])
			avg, _ := strconv.Atoi(m[3])
			max, _ := strconv.Atoi(m[4])
			summary = append(summary, ThreadStat{
				Thread: thread,
				Min:    min,
				Avg:    avg,
				Max:    max,
			})
		}
	}

	c.JSON(200, gin.H{"summary": summary})
}
