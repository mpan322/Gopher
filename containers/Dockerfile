FROM openeuler/openeuler:latest

RUN dnf update -y && \
    dnf install -y trace-cmd iproute kmod && \
    dnf clean all

# RUN mkdir -p /sys/fs/bpf /sys/kernel/tracing /sys/kernel/debug

CMD ["/bin/bash"]
