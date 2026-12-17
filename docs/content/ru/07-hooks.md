# Хуки

```jsonc
{
  "hooks": {
    "beforeBump":   ["pnpm typecheck", "pnpm test"],  // до любых изменений файлов
    "afterBump":    ["pnpm build"],                   // файлы записаны, ничего ещё не закоммичено
    "afterRelease": ["echo released ${version}"]      // после публикации
  }
}
```

- Команды выполняются через shell по порядку, с подключённым терминалом. Ненулевой код выхода останавливает релиз.
- Шаблоны: `${version}`, `${latestVersion}`, `${name}`, `${tagName}`.
- В dry-run хуки не выполняются — они выводятся с префиксом `[dry-run]`.
- Файлы, созданные хуком, автоматически не коммитятся; shipeasy добавляет в индекс только `package.json`, обновлённый lock-файл и changelog.
