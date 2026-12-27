## Перехват

Код, в котором возможна ошибка, пишется в `attempt`. Если она случилась, выполнится `rescue`. Блок `ensure` выполняется в любом случае.

```zyron
func divide(a, b):
    when b == 0:
        trigger "Division by zero"
    give a / b

attempt:
    show(divide(10, 0))
rescue:
    show("Error")
ensure:
    show("Finished")
```

```output
Error
Finished
```

После `attempt` нужен хотя бы один из двух блоков. `rescue` перехватывает любую ошибку. Получить её текст внутри `rescue` пока нельзя.

## Своя ошибка

`trigger` останавливает обычный ход программы. Если ошибку никто не перехватил, программа завершится и покажет, где это случилось:

```zyron error
func f():
    trigger "boom"

f()
```

```output
RuntimeError: boom at 2:5
  at f+31
  at <module>+20
```

## Порядок ensure

`ensure` выполняется и тогда, когда функция уже возвращает результат через `give`.

```zyron
func read():
    attempt:
        give "результат"
    ensure:
        show("закрываем файл")

show(read())
```

```output
закрываем файл
результат
```

Внутри самого `ensure` нельзя использовать `give`, `stop` и `skip`.

## Частые ошибки

| Название | Когда возникает |
| --- | --- |
| `SyntaxError` | Нарушен синтаксис |
| `NameError` | Имя не существует или закреплено через `seal` |
| `TypeError` | Значение не того типа |
| `ValueError` | Тип верный, но значение не подходит |
| `IndexError` | Индекс за границей |
| `KeyError` | Нет такого ключа в словаре |
| `ZeroDivisionError` | Деление на ноль |
| `OverflowError` | Число не помещается в `whole` |
| `ImportError` | Модуль не найден |
| `CancelledError` | Задача отменена |
