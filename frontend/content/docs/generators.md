## Итераторы

`iter` создаёт итератор, а `next` берёт из него по одному элементу.

```zyron
cursor = iter([10, 20])
show(next(cursor))
show(next(cursor))
```

```output
10
20
```

Когда элементы закончились, `next` вызывает `StopIteration`. Цикл `cycle` обрабатывает это сам.

## Генераторы

Функция с `emit` становится генератором. Она выдаёт значение, останавливается и ждёт следующего запроса.

```zyron
func numbers(limit: whole):
    x = 0
    until x >= limit:
        emit x
        x += 1

cycle x within numbers(3):
    show(x)
```

```output
0
1
2
```

Значения вычисляются по одному, поэтому длинная последовательность не занимает память.

## Когда выполняется код

Вызов генератора ещё не запускает его тело. Оно начнёт работать при первом `next`.

```zyron
func example():
    show("Started")
    emit 10
    emit 20

g = example()
show("Created")
show(next(g))
show(next(g))
```

```output
Created
Started
10
20
```

В генераторе нельзя вернуть значение через `give` и нельзя объявить его как `async`.
