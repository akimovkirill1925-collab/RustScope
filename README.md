# RustScope

A local server browser for the game Rust. Find a low-population solo world, check the next estimated wipe, or compare recent player counts before joining. The interface supports English and Russian. Switch with **EN / RU** in the header. Your choice stays in this browser. Server names are shown as published by their owners.

## Try it offline

Use Python 3.12 or newer. No packages, accounts or API keys are required.

```sh
python server.py --open
```

On Windows, double-click **Demo.cmd**. On Linux or macOS you may need python3. Open http://127.0.0.1:8766/ if the browser does not start. Stop with Ctrl+C. Use --port 8800 if the default port is busy.

The demo contains six fictional servers. Search for **Harbor**, click the name to inspect twelve samples, then click the star and switch to **Favorites** (Избранное). Demo connections are disabled.

## Finding a server

Combine **Wipes today**, **Free slots** and **With players** above the list. Use the filters panel for a specific team size or rate. Press **/** to search. On small screens tap **Filters** to expand the panel. Switching languages keeps the current search and filters.

## Live directories

Windows users can launch **Start.cmd** for live results. The first run starts with an empty cache.

```sh
python server.py --live --open
```

Review the source list in server.py and the directories’ terms before enabling live access. Remove any entries you lack permission to query. Live mode requests the first page of each configured directory about every five minutes. Seven adapters in pages.py follow pagination up to page 100 with an eight-second minimum delay per worker and local caching. Remove the corresponding entries in both files to disable a directory. Later pages refresh less often and may lack history. It does not probe game servers. The browser checks the local API every 30 seconds.

- Filter by team size, gather rate, PvE, population, source or available slots.
- Search by name or address. Press / to focus search. Copy an F1 command or open Steam for a trusted address.
- Click a name for up to twelve observations from the last hour at the time of the last successful update. Bars represent samples. Missed intervals are omitted.
- Favorites stay in the browser. Deleting site data clears them. Changing the port changes the browser storage origin.

Directory layouts change. Some adapters may return no results. Failed sources can show cached listings up to 24 hours old. Check the timestamp before joining. Player counts come from the first matching source. Wipes and labels are estimates. Name-based matches can combine distinct servers.

## Быстрый старт

Выбирай язык кнопкой **EN / RU**. Быстрые фильтры над списком можно сочетать. На телефоне нажми **Фильтры**, чтобы раскрыть дополнительные настройки.

Запусти **Demo.cmd** или выполни `python server.py --open`. В деморежиме работают поиск, фильтры, избранное и календарь. Нажми на название сервера, чтобы посмотреть график онлайна. Для остановки нажми Ctrl+C в терминале.

Файл **Start.cmd** или команда `python server.py --live --open` включает запросы к сторонним каталогам. Перед запуском проверь правила источников в server.py. Если каталог недоступен, приложение может показывать данные из кэша до 24 часов. Даты вайпов приблизительные. Подключайся только к знакомым серверам.

## Contributing

Run these checks from the repository root with Python and Node.js 20+.

```sh
python -m unittest -v
node --check app.js
python -c "import json,demo; print(json.dumps(demo.snapshot()))" | node test_ui.cjs
```

Include the adapter ID and a minimal synthetic fixture for parser fixes. For interface changes include viewport size and steps to reproduce. Keep private logs, real server dumps and credentials out of issues and commits.

Next priorities are English UI strings, adapter fixtures for each source and optional per-source refresh rules. See [security notes](SECURITY.md). Independent community project.

## Compare favorites and receive Telegram alerts

Star at least two servers, open Favorites and expand Compare servers. The table follows the active filters and shows the first six results in the current sort order.

Telegram delivery is optional and disabled by default. Only live mode sends alerts. Set RUSTSCOPE_TG_TOKEN, RUSTSCOPE_TG_CHAT and RUSTSCOPE_WATCH in the process environment. Watch up to 20 comma-separated host:port addresses. The watch list is independent of browser favorites. Messages contain addresses and event details. No inbound bot endpoint is required.

### Настройка Telegram в Windows

Создай бота через [BotFather](https://t.me/BotFather), открой личный чат с ботом и нажми Start. Нужен числовой ID чата. Его можно узнать по полю message.chat.id в [getUpdates](https://core.telegram.org/bots/api#getupdates) для своего бота. Не публикуй токен и не присылай его в чат.

В PowerShell из папки проекта выполни команды ниже. Укажи адреса в формате IP:порт через запятую, без слова connect.

```powershell
$env:RUSTSCOPE_TG_CHAT = Read-Host "ID чата"
$env:RUSTSCOPE_WATCH = Read-Host "Адреса серверов"
$secret = Read-Host "Токен бота" -AsSecureString
try {
    $env:RUSTSCOPE_TG_TOKEN = [System.Net.NetworkCredential]::new("", $secret).Password
    py -3 server.py --live
} finally {
    Remove-Item Env:RUSTSCOPE_TG_TOKEN
    $secret.Dispose()
}
```

Программа проверяет каталоги примерно каждые пять минут, пока запущена. Если заполненный сервер освободился, придёт сообщение. Повторные уведомления о местах ограничены одним за 30 минут на сервер. Предупреждение о вайпе приходит один раз для указанной даты, когда она приходится на сегодня или завтра по местному времени. Для прогнозов только по дню недели оповещений нет. Даты могут меняться. Состояние сохраняется в .telegram-state.json локально. При отключении компьютера кратковременные события могут быть пропущены.
