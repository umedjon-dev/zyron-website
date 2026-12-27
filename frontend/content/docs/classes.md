## Объявление класса

`blueprint` описывает класс. Метод `init` запускается при создании объекта, а `this` указывает на сам объект.

```zyron
blueprint User:
    func init(this, name: text):
        this.name = name

    func greet(this):
        show("Привет, " + this.name + "!")

user = User("Ali")
user.greet()
show(user.name)
```

```output
Привет, Ali!
Ali
```

`this` всегда пишется первым параметром метода.

## Поля класса

Поле из тела `blueprint` общее для всех объектов. Присваивание через объект меняет значение только у него.

```zyron
blueprint Counter:
    step = 1

fast = Counter()
fast.step = 5
show(fast.step, Counter.step)
```

```output
5 1
```

## Наследование

Родитель указывается в скобках. Он может быть только один.

```zyron
blueprint Animal:
    func init(this, name):
        this.name = name
    func speak(this):
        show(this.name, "молчит")

blueprint Dog(Animal):
    func speak(this):
        show(this.name, "лает")

Animal("Рыбка").speak()
Dog("Рекс").speak()
```

```output
Рыбка молчит
Рекс лает
```

Конструктор `init` здесь унаследован от `Animal`.

## Метаклассы

Метакласс вмешивается в создание самого класса. Его указывают через `meta`. Метод `before_create` срабатывает до создания, `after_create` — после.

```zyron
blueprint Audit:
    func before_create(this, name):
        show("Creating", name)
    func after_create(this, cls):
        cls.ready = cls.enabled

blueprint User(meta=Audit):
    enabled = true

show(User.ready)
```

```output
Creating User
true
```

Это редкий инструмент: для обычных программ он не нужен.
