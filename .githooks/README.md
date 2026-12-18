# Git hooks (repo)

## Установка (один раз на клон)

```bash
git config core.hooksPath .githooks
```

Не трогает global config. Агент в пайплайне может напомнить эту команду; не выставляет hooksPath сам без просьбы.

## Hooks

| Hook                 | Назначение                                              |
| -------------------- | ------------------------------------------------------- |
| `prepare-commit-msg` | Удаляет `Co-authored-by: …Cursor…` из сообщения коммита |
