## Задачи

Вызов `async func` не выполняет функцию сразу, а создаёт задачу. `await` ждёт её результат.

```zyron
async func load(x):
    show("загружаем", x)
    give x * 10

first = load(1)
second = load(2)
show("задачи созданы")
show(await first + await second)
```

```output
задачи созданы
загружаем 1
загружаем 2
30
```

`await` можно писать внутри `async func` и на верхнем уровне файла. Все задачи работают по очереди в одном потоке.

## Ошибки

Ошибка внутри задачи приходит туда, где её ждут. Там её и перехватывают:

```zyron
async func fail():
    trigger "original"

attempt:
    await fail()
rescue:
    show("caught")
```

```output
caught
```

Если ошибку задачи никто не дождался, программа завершится с кодом 1.

## Отмена

`cancel(task)` возвращает `true`, если задача отменена, и `false`, если она уже завершена, отменена или выполняется прямо сейчас.

```zyron
async func answer():
    give 5

async func job():
    attempt:
        await answer()
    ensure:
        show("cleanup")

task_one = job()
await answer()
show(cancel(task_one))
attempt:
    await task_one
rescue:
    show("cancelled")
```

```output
true
cleanup
cancelled
```

- Задача, которая ещё не началась, отменяется сразу, её `ensure` не запускается.
- Приостановленная задача получает `CancelledError` в месте своего `await` и выполняет `ensure`.
- Задача может перехватить отмену через `rescue` и продолжить работу.

Асинхронной работы с файлами и сетью пока нет. `input()` останавливает всю программу до ввода.
