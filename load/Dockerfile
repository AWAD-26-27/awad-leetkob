FROM node:22-bookworm-slim
WORKDIR /app
COPY --chmod=644 load/http.mjs load/load-test.mjs ./load/
COPY --chmod=644 eval/dev/solutions/sort-merge/s01.cpp ./eval/dev/solutions/sort-merge/
RUN find /app -type d -exec chmod 755 {} +
USER node
ENTRYPOINT ["node", "load/load-test.mjs"]
