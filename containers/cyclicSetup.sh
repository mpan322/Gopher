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

# place commands here
sudo docker exec --privileged trace-container bash -c '
  set -e
  dnf update -y
  dnf install -y git gcc make glibc-devel numactl-devel kernel-tools-libs-devel

  cd /root
  git clone https://git.kernel.org/pub/scm/utils/rt-tests/rt-tests.git
  cd rt-tests
  make -j$(nproc)
  cp cyclictest /usr/local/bin/

  mount -t debugfs none /sys/kernel/debug || true
  mount -t tracefs nodev /sys/kernel/tracing || true
  mount -t bpf bpf /sys/fs/bpf || true
'

docker exec --privileged -dit trace-container trace-cmd start
