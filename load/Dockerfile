FROM node:22-bookworm-slim
WORKDIR /app
COPY load/http.mjs load/load-test.mjs ./load/
COPY eval/dev/solutions/sort-merge/s01.cpp ./eval/dev/solutions/sort-merge/
USER node
ENTRYPOINT ["node", "load/load-test.mjs"]
