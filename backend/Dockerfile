FROM python:3.15-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 ZYRON_DATA_DIR=/data
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir --disable-pip-version-check -r requirements.txt
COPY app app
COPY seed seed
RUN useradd --system --uid 10001 zyron && mkdir /data && chown zyron /data
USER zyron
VOLUME /data
EXPOSE 8100
# seed наполняет только пустой сайт, ensure_admin создаёт только первого администратора,
# поэтому запускать их каждый раз безопасно.
CMD ["sh", "-c", "python -m app.seed && python -m app.ensure_admin && exec python -m uvicorn app.main:app --host 0.0.0.0 --port 8100"]
