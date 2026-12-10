FROM alpine:3.20

RUN apk update && apk add --no-cache \
    postgresql \
    postgresql-contrib \
    bash

RUN mkdir -p /var/lib/postgresql/data /run/postgresql \
    && chown -R postgres:postgres /var/lib/postgresql /run/postgresql

COPY tools/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

EXPOSE 5432

USER postgres

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]