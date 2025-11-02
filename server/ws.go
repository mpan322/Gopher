package main

import (
	"fmt"
	"io"
	"os/exec"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

type Topic struct {
	Container  string   `json:"container"`
	ProcessIds []int    `json:"process_ids"`
	Filters    []string `json:"filters"`
}

type Event struct {
	topic Topic
	conn  *websocket.Conn
	idx   int
}

func stringFilters(filters []string) string {
	return strings.Join(filters, " ")
}

func stringProcs(pids []int) string {
	pidsStrs := make([]string, len(pids))
	for i, pid := range pids {
		pidsStrs[i] = fmt.Sprintf("%d", pid)
	}
	return strings.Join(pidsStrs, " ")
}

func WsHelper(tc chan Event) {
	fmt.Println("starting ws helper")
	buff := make([]byte, 1024)
	isSet := false
	var event Event
	var cmd *exec.Cmd
	var pipe io.ReadCloser

	for {
		select {
		case ev := <-tc:
			if isSet {
				killCmd := exec.Command("docker", "exec", "trace-container", "killall", "trace-cmd")
				killCmd.Run()
			}
			event = ev

			// setup the command for tracing
			var err error
			cmd = exec.Command("docker", "exec", "-i", "trace-container", "bash", "-c",
				fmt.Sprintf("echo %s > /sys/kernel/tracing/set_ftrace_filter; ", stringFilters(event.topic.Filters))+
					fmt.Sprintf("echo %s > /sys/kernel/tracing/set_ftrace_pid; ", stringProcs(event.topic.ProcessIds))+
					"trace-cmd stream -p function")
			pipe, err = cmd.StdoutPipe()
			if err != nil {
				fmt.Println("failed to make pipe", err)
				continue
			}
			err = cmd.Start()
			if err != nil {
				fmt.Println("failed to start command", err)
				continue
			}

			isSet = true
		default:
			if !isSet {
				continue
			}

			n, err := pipe.Read(buff)
			if n == 0 {
				continue
			}
			if err != nil {
				fmt.Println("error reading from pipe")
				continue
			}

			fmt.Println(string(buff))
			err = event.conn.WriteMessage(websocket.TextMessage, buff)
			if err != nil {
				fmt.Println("error writing to output")
				continue
			}
		}
	}
}

func MkHandleWs(r *gin.Engine) {
	tc := make(chan Event)
	go WsHelper(tc)

	r.GET("/ws", func(c *gin.Context) {
		conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
		if err != nil {
			c.JSON(500, err.Error())
			return
		}
		defer conn.Close()

		var topic Topic
		for {
			err = conn.ReadJSON(&topic)
			if err != nil {
				fmt.Println("error encountered", err)
				return
			}
			fmt.Println("set topic")
			tc <- Event{
				topic: topic,
				conn:  conn,
			}
		}
	})
}
