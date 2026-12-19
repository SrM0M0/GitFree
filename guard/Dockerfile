FROM debian:trixie-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 clamav && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/guard
COPY guard.py build.py ./
USER 1000:1000
ENTRYPOINT ["python3","-B","guard.py","/project","--output","/reports"]
