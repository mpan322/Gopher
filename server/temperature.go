package main

import (
	"fmt"
	"os/exec"
	"strings"

	"github.com/gin-gonic/gin"
)

type Temperature struct {
	Type string `json:"type"`
	Temp string `json:"temp"`
}

type GetTemperatureDto struct {
	Container string `json:"container"`
}

func HandleTemperature(c *gin.Context) {
	container := c.Query("container")
	if container == "" {
		c.JSON(400, gin.H{
			"message": "container is required",
		})
		return
	}
	fmt.Println("container:", container)

	param := `for zone in /sys/class/thermal/thermal_zone*; do echo "$(cat $zone/type) $(cat $zone/temp)"; done`
	cmd := exec.Command("docker", "exec", container, "sh", "-c", param)

	data, err := cmd.Output()
	if err != nil {
		fmt.Println("output error:", err)
		c.JSON(400, err.Error())
		return
	}

	lines := strings.Split(strings.TrimSpace(string(data)), "\n")
	fmt.Println("lines:", lines)
	output := make([]Temperature, 0)
	for _, line := range lines {
		if len(line) == 0 {
			continue
		}
		line = strings.TrimSpace(line)
		splits := strings.Split(line, " ")
		if len(splits) != 2 {
			continue
		}
		t := Temperature{
			Type: splits[0],
			Temp: splits[1],
		}
		output = append(output, t)
	}

	c.JSON(200, gin.H{
		"temperatures": output,
	})
}
