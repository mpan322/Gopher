#!/usr/bin/env bash
set -e

sudo docker build -t trace-env .

sudo docker rm -f trace-container 2>/dev/null || true

sudo docker run -dit --privileged \
  --name trace-container \
  trace-env


function trace-cmd() {
    su -
    mount -t bpf bpf /sys/fs/bpf
    mount -t tracefs nodev /sys/kernel/tracing
    mount -t debugfs none /sys/kernel/debug
}

docker exec --privileged -dit trace-container trace-cmd start

# # now run sudo docker exec -it trace-container trace-cmd stream -p function from outside and that shit works 
# # sudo docker exec -it trace-container cat /sys/kernel/tracing/available_filter_functions


# # sudo docker exec -it trace-container bash -c "echo schedule > /sys/kernel/tracing/set_ftrace_filter"
# # sudo docker exec -it trace-container trace-cmd stream -p function

# sudo docker exec -it trace-container bash -c '
#   echo schedule > /sys/kernel/tracing/set_ftrace_filter;
#   echo 1234 > /sys/kernel/tracing/set_ftrace_pid;
#   trace-cmd stream -p function
# '
