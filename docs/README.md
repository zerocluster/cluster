# Introduction

<!-- Tell about the project -->

## Install

```sh
npm install @zerocluster/cluster
```

## Debug

```sh
docker run \
    --rm -it \
    --network devel_network \
    -v /var/local/zerocluster/cluster:/var/local/package \
    --hostname cluster \
    --entrypoint bash \
    ghcr.io/zerocluster/cluster
```
