package main

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/shirou/gopsutil/v3/cpu"
)

func HandleCpu(c *gin.Context) {
	// get cpu usage
	perCore, err := cpu.Percent(time.Second, true)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// parse core usage data
	cores := make([]gin.H, len(perCore))
	for i, usage := range perCore {
		cores[i] = gin.H{
			"core":  i,
			"usage": usage,
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"timestamp": time.Now().Format(time.RFC3339),
		"cores":     cores,
	})
}
