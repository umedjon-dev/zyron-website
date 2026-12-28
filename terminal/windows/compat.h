/* Чего не хватает Zyron в Windows. Подключается ключом -include, код языка не меняется. */
#pragma once
#include <errno.h>
#include <io.h>
#include <limits.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

#undef PATH_MAX
#define PATH_MAX 4096

/* У обычного stat в Windows st_ino всегда ноль, и все файлы выглядят одним и тем же. */
struct zy_win_stat {
    unsigned short st_mode;
    long long st_size;
    uint64_t st_dev, st_ino;
};

int zy_win_stat(const char *path, struct zy_win_stat *out);
int zy_win_fstat(int fd, struct zy_win_stat *out);
char *zy_win_realpath(const char *path, char *out); /* с прямыми чертами: по ним Zyron ищет папку */
int zy_win_rename(const char *from, const char *to); /* заменяет существующий файл */
int zy_win_fgetc(FILE *in);                          /* русский ввод с клавиатуры */

#ifndef ZY_WIN_COMPAT
#define stat zy_win_stat
#define lstat zy_win_stat
#define fstat zy_win_fstat
#define realpath zy_win_realpath
#define rename zy_win_rename
#undef fgetc
#define fgetc zy_win_fgetc
#endif
