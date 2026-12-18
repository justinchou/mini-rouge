FROM node:22-alpine
RUN sed 's/dl-cdn.alpinelinux.org/mirrors.aliyun.com/g' /etc/apk/repositories > /tmp/mirrors && \
    (apk --repositories-file /tmp/mirrors add --no-cache chromium font-noto-cjk || apk add --no-cache chromium font-noto-cjk)
