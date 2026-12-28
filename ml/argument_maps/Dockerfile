# Argument-map API. Default image serves the rule-based mapper and Sarvam voice (small, no PyTorch).
# Build with --build-arg WITH_MODEL=1 to include PyTorch + PEFT and serve a LoRA adapter:
#   docker build --build-arg WITH_MODEL=1 -t argmap-api:model .
#   docker run -p 8000:8000 -v $PWD/checkpoints:/app/checkpoints \
#     -e ARGMAP_ADAPTER=/app/checkpoints/argmap-lora -e SARVAM_API_KEY=... argmap-api:model
FROM python:3.12-slim

ARG WITH_MODEL=0
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /app

COPY requirements.txt requirements-ml.txt ./
RUN pip install -r requirements.txt \
 && if [ "$WITH_MODEL" = "1" ]; then \
      pip install --index-url https://download.pytorch.org/whl/cpu torch \
      && pip install -r requirements-ml.txt; \
    fi

COPY argmap ./argmap
RUN useradd --create-home app && chown -R app /app
USER app

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s CMD python -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:8000/health')"
CMD ["uvicorn", "argmap.api:app", "--host", "0.0.0.0", "--port", "8000"]
