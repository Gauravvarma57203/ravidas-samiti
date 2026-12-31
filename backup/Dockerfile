FROM postgres:17-alpine
RUN apk add --no-cache age tzdata
COPY backup.sh /usr/local/bin/backup
RUN sed -i 's/\r$//' /usr/local/bin/backup && chmod 755 /usr/local/bin/backup
ENTRYPOINT ["backup"]
CMD ["daily"]
