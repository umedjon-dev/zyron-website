## Условия

`when` проверяет условие, `maybe` добавляет ещё одно, `else` срабатывает, если ничего не подошло.

```zyron
score = 80

when score >= 90:
    show("Excellent")
maybe score >= 70:
    show("Good")
else:
    show("Try again")
```

```output
Good
```

Ноль, пустая строка и `nil` считаются ложью.

## Цикл cycle

`cycle` перебирает элементы коллекции, диапазона или генератора.

```zyron
cycle number within [10, 20, 30]:
    show(number)
```

```output
10
20
30
```

Для чисел подряд используйте `span(начало, конец, шаг)`. Конец не входит, шаг можно не указывать.

```zyron
cycle i within span(10, 0, -3):
    show(i)
```

```output
10
7
4
1
```

## Цикл until

`until` повторяет тело, пока условие ложно. Это наоборот по сравнению с `while`: читайте его как «до тех пор, пока не».

```zyron
i = 0
until i >= 3:
    show(i)
    i += 1
```

```output
0
1
2
```

## stop и skip

`stop` завершает цикл, `skip` переходит к следующему элементу.

```zyron
cycle i within span(0, 6):
    when i == 2:
        skip
    when i == 4:
        stop
    show(i)
```

```output
0
1
3
```

## Пустой блок

`null` ничего не делает. Он нужен там, где блок обязателен, но писать в нём пока нечего. Не путайте его со значением `nil`.

```zyron
func todo():
    null

show(todo())
```

```output
nil
```
