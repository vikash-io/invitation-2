FROM alpine:3.22
ARG TARGETARCH
ARG PB_VERSION=0.40.6
WORKDIR /pb
# Pin the release manifest so a replaced archive cannot supply its own digest.
RUN set -eu; \
    release="https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}"; \
    archive="pocketbase_${PB_VERSION}_linux_${TARGETARCH}.zip"; \
    wget -qO checksums.txt "$release/checksums.txt"; \
    echo "5fb8bb01cc69a9bd883e3911cd432285e208be0feff5a95978d6b3094c25ef94  checksums.txt" | sha256sum -c -; \
    wget -qO "$archive" "$release/$archive"; \
    awk -v name="$archive" '$2 == name' checksums.txt > selected.sha256; \
    test -s selected.sha256; \
    sha256sum -c selected.sha256; \
    unzip "$archive" pocketbase; \
    rm "$archive" checksums.txt selected.sha256
COPY entrypoint.sh .
COPY pb_hooks/ ./pb_hooks/
ENTRYPOINT ["sh", "entrypoint.sh"]
