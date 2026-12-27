Типы в Zyron необязательны. Можно писать без них, а можно указать там, где важна точность.

## Аннотации

Тип пишется после имени через двоеточие. Zyron проверит каждое присваивание.

```zyron
age: whole = 20
price: real = 5
name: text = "ZYRON"
active: logic = true
show(age, price, name, active)
```

```output
20 5.0 ZYRON true
```

Целое число `5` превратилось в `5.0`, потому что переменная объявлена как `real`.

Если тип не подходит и это видно из текста программы, она не запустится:

```zyron error
age: whole = 20
age = "Hello"
```

```output
main.zy:2:7: TypeError: expected whole, got text
```

Когда тип становится известен только во время работы, ошибку можно перехватить через `rescue`:

```zyron
func total(count: whole, cost: real):
    give count * cost

value: dynamic = "three"
show(total(3, 5))
attempt:
    show(total(value, 5))
rescue:
    show("expected a whole number")
```

```output
15.0
expected a whole number
```

`dynamic` разрешает любое значение.

## Простые типы

| Тип | Что хранит | Пример |
| --- | --- | --- |
| `whole` | Целое число, 64 бита | `42` |
| `real` | Дробное число | `3.14` |
| `logic` | Истина или ложь | `true`, `false` |
| `text` | Строка в UTF-8 | `"ZYRON"` |
| `rune` | Один символ Unicode | `'Z'` |
| `octet` | Байт от 0 до 255 | `code: octet = 255` |
| `nil` | Отсутствие значения | `nil` |

Строки пишутся в двойных кавычках, отдельные символы — в одинарных. Если целое число не помещается в 64 бита, возникает `OverflowError`.

## Коллекции

`list`, `tuple`, `map`, `set` и `span`. Подробнее в разделе [«Коллекции»](/docs/collections).

## Остальные типы

| Тип | Что это |
| --- | --- |
| `callable` | Функция или класс |
| `instance` | Объект класса |
| `iterator` | Итератор |
| `stream` | Генератор |
| `module` | Подключённый модуль |
| `fault` | Ошибка |
| `task` | Асинхронная задача |

## Узнать и преобразовать тип

```zyron
show(type(42), type(1.5), type("a"), type([1]))
show(whole("42"), whole(-3.7), real("1.25"), text(5) + "!")
```

```output
whole real text list
42 -3 1.25 5!
```
