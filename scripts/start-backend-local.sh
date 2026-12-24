#!/bin/sh
set -eu
cd -- "$(dirname -- "$0")/../backend"
exec go run .
