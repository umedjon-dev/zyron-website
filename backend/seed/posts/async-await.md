В основную ветку вошла поддержка асинхронных функций ([PR 3](https://github.com/Zaynab09/Our_Language/pull/3)).

Вызов `async func` создаёт задачу, а `await` ждёт её результат. Все задачи выполняются по очереди в одном потоке: пока одна ждёт, работает другая.

## Отмена задачи

Функция `cancel(task)` просит задачу остановиться. Блок `ensure` при этом всё равно выполнится, так что задача успеет закончить важные дела.

```zyron
async func tick():
    give "done"

async func worker():
    attempt:
        show("started")
        await tick()
        show("unreachable")
    ensure:
        show("cleanup", await tick())

task_one = worker()
await tick()
show(cancel(task_one), cancel(task_one))
attempt:
    await task_one
rescue:
    show("cancelled")
```

```output
started
true false
cleanup done
cancelled
```

Первый вызов `cancel` вернул `true`, второй вернул `false`: задача уже отменена.

Асинхронного чтения файлов и сети пока нет, это в планах. Подробнее читайте в разделе [«Асинхронность»](/docs/async).
