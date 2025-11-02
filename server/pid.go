package main

import (
	"fmt"
	"os/exec"

	"github.com/gin-gonic/gin"
)

type Pid struct {
	Result string `json:"result"`
}

func HandlePid(c *gin.Context) {
	container := c.Query("container")
	if container == "" {
		c.JSON(400, gin.H{
			"message": "container is required",
		})
		return
	}
	fmt.Println("container:", container)

	param := `ps -eo pid,cmd`
	cmd := exec.Command("docker", "exec", container, "bash", "-c", param)

	data, err := cmd.Output()
	if err != nil {
		fmt.Println("output error:", err)
		c.JSON(400, err.Error())
		return
	}
	fmt.Println("output:", string(data))

	c.JSON(200, Pid{
		Result: string(data),
	})
}
