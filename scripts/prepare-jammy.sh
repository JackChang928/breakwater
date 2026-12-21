#!/bin/bash
# Optional Ubuntu 22.04 / amd64 runtime for machines without sudo.
set -eu
cd "$(dirname "$0")/.."
mkdir -p .local-webkit
cd .local-webkit
apt download libgtk-4-1 libevent-2.1-7 libgstreamer-plugins-bad1.0-0 libavif13 libgraphene-1.0-0 libcloudproviders0 libyuv0 libgav1-0 libabsl20210324
for deb in ./*.deb; do dpkg-deb -x "$deb" .; done
cp -a usr/lib/x86_64-linux-gnu/. lib/
