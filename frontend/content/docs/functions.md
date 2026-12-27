## Объявление

`func` объявляет функцию, `give` возвращает результат. Без `give` функция вернёт `nil`.

```zyron
func add(a, b):
    give a + b

show(add(10, 20))
```

```output
30
```

Параметрам можно указать тип:

```zyron
func total(count: whole, cost: real):
    give count * cost

show(total(3, 5))
```

```output
15.0
```

## Рекурсия

```zyron
func factorial(n):
    when n <= 1:
        give 1
    give n * factorial(n - 1)

show(factorial(5))
```

```output
120
```

## Замыкания

Функция может вернуть другую функцию. Та запомнит переменные, рядом с которыми появилась.

```zyron
func make_multiplier(factor):
    func multiply(x):
        give factor * x
    give multiply

double = make_multiplier(2)
triple = make_multiplier(3)
show(double(5), triple(5))
```

```output
10 15
```

## Область видимости

Присваивание внутри функции создаёт её собственную переменную и не меняет внешнюю.

```zyron
func outer():
    x = 1
    func inner():
        x = 5
        show(x)
    inner()
    show(x)

outer()
```

```output
5
1
```

Блоки `when`, `cycle` и `until` новой области не создают.

## Функции-обёртки

Функцию можно передать как значение. Так удобно добавлять поведение, не меняя её код.

```zyron
func decorate(f):
    func wrapped():
        show("Before")
        give f()
    give wrapped

func greet():
    show("Hello")

greet_loudly = decorate(greet)
greet_loudly()
```

```output
Before
Hello
```
