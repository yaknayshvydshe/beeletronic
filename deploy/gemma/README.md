# Gemma 4 E4B OBLITERATED no host de GPU

Este diretório baixa o GGUF do bucket privado e sobe um servidor
OpenAI-compatible com llama.cpp. O Beeletronic consome pela rota `bee-gemma`
do LiteLLM.

## Requisitos

- GPU com pelo menos 8 GB de VRAM (Q4_K_M) ou 12 GB para Q5.
- Docker com NVIDIA Container Toolkit.
- Token da Hugging Face com leitura no bucket.

## 1. Baixar o modelo

```bash
export HF_TOKEN=hf_...
pip install -U huggingface_hub
hf auth login --token "$HF_TOKEN"
mkdir -p models
hf buckets cp \
  hf://buckets/igorgulak/gemma-4-E4B-it-OBLITERATED-bucket/gemma-4-E4B-it-OBLITERATED-Q4_K_M.gguf \
  ./models/gemma-4-E4B-it-OBLITERATED-Q4_K_M.gguf
```

O Q4_K_M tem ~5,3 GB. O Q5_K_M tem ~5,8 GB e o Q8_0 ~8 GB.

## 2. Subir o llama.cpp

```bash
docker compose up -d
curl http://127.0.0.1:8080/v1/models
```

O primeiro teste de chat:

```bash
curl http://127.0.0.1:8080/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{"model":"gemma-4-e4b-it","messages":[{"role":"user","content":"Diga olá em uma frase."}],"max_tokens":64}'
```

## 3. Ligar no Beeletronic

No host do Beeletronic (Fly), defina:

```bash
flyctl secrets set \
  GEMMA_API_BASE="https://SEU-HOST/v1" \
  GEMMA_API_KEY="a-chave-do-seu-proxy" \
  BEE_ROUTE="bee-gemma"
```

Se o host estiver fora do Fly, exponha por HTTPS e proteja com uma chave.
`GEMMA_API_BASE` deve terminar em `/v1`. O LiteLLM usa `openai/` e chama
`/chat/completions`.

## Custo e risco

- GPU 8–12 GB em nuvem custa por hora; não deixe ligada sem uso.
- O modelo é um fine-tune "OBLITERATED"; revise as saídas antes de publicar
  qualquer texto no site.
- O bucket é privado; não commite o token nem o GGUF.
