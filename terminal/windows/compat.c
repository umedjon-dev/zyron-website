#define ZY_WIN_COMPAT
#include "compat.h"
#include <windows.h>

int _dowildcard = 0; /* не разворачивать * в аргументах, как это делает компилятор по умолчанию */

static int fail(void)
{
    switch (GetLastError()) {
    case ERROR_FILE_NOT_FOUND:
    case ERROR_PATH_NOT_FOUND:
    case ERROR_INVALID_NAME:
    case ERROR_BAD_PATHNAME:
    case ERROR_BAD_NETPATH:
    case ERROR_INVALID_DRIVE: errno = ENOENT; break;
    case ERROR_ACCESS_DENIED:
    case ERROR_SHARING_VIOLATION: errno = EACCES; break;
    default: errno = EIO;
    }
    return -1;
}

static HANDLE open_any(const char *path)
{
    return CreateFileA(path, 0, FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE, NULL,
                       OPEN_EXISTING, FILE_FLAG_BACKUP_SEMANTICS, NULL);
}

static int describe(HANDLE file, struct zy_win_stat *out)
{
    BY_HANDLE_FILE_INFORMATION info;
    memset(out, 0, sizeof *out);
    if (GetFileType(file) != FILE_TYPE_DISK) {
        out->st_mode = S_IFCHR;
        return 0;
    }
    if (!GetFileInformationByHandle(file, &info)) return fail();
    out->st_mode = info.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY ? S_IFDIR : S_IFREG;
    out->st_size = (long long)info.nFileSizeHigh << 32 | info.nFileSizeLow;
    out->st_dev = info.dwVolumeSerialNumber;
    out->st_ino = (uint64_t)info.nFileIndexHigh << 32 | info.nFileIndexLow;
    return 0;
}

int zy_win_stat(const char *path, struct zy_win_stat *out)
{
    HANDLE file = open_any(path);
    if (file == INVALID_HANDLE_VALUE) return fail();
    int result = describe(file, out);
    CloseHandle(file);
    return result;
}

int zy_win_fstat(int fd, struct zy_win_stat *out)
{
    return describe((HANDLE)_get_osfhandle(fd), out);
}

char *zy_win_realpath(const char *path, char *out)
{
    char full[PATH_MAX];
    HANDLE file = open_any(path);
    if (file == INVALID_HANDLE_VALUE) {
        fail();
        return NULL;
    }
    DWORD n = GetFinalPathNameByHandleA(file, full, sizeof full, FILE_NAME_NORMALIZED);
    if (n == 0 || n >= sizeof full) n = GetFullPathNameA(path, sizeof full, full, NULL);
    CloseHandle(file);
    if (n == 0 || n >= sizeof full) {
        errno = ENAMETOOLONG;
        return NULL;
    }
    char *start = full;
    if (!strncmp(full, "\\\\?\\UNC\\", 8)) {
        start = full + 6; /* \\?\UNC\server -> \\server */
        *start = '\\';
    } else if (!strncmp(full, "\\\\?\\", 4)) {
        start = full + 4;
    }
    for (char *p = start; *p; p++)
        if (*p == '\\') *p = '/';
    if (!out) return _strdup(start);
    return strcpy(out, start);
}

int zy_win_rename(const char *from, const char *to)
{
    return MoveFileExA(from, to, MOVEFILE_REPLACE_EXISTING) ? 0 : fail();
}

/* Чтение консоли через обычный fgetc теряет русские буквы, поэтому читаем её в UTF-16. */
int zy_win_fgetc(FILE *in)
{
    static char bytes[4096];
    static int at, count;
    HANDLE console;
    DWORD mode;
    if (in != stdin) return fgetc(in);
    if (at < count) return (unsigned char)bytes[at++];
    console = (HANDLE)_get_osfhandle(_fileno(stdin));
    if (!GetConsoleMode(console, &mode)) return fgetc(in);

    static WCHAR kept; /* первая половина символа, разрезанного границей буфера */
    WCHAR line[1024];
    DWORD got = 0, start = kept ? 1 : 0;
    line[0] = kept;
    kept = 0;
    if (!ReadConsoleW(console, line + start, 1023, &got, NULL) || got == 0) return EOF;
    got += start;
    if (line[0] == 0x1a) return EOF; /* Ctrl+Z */
    if (line[got - 1] >= 0xd800 && line[got - 1] < 0xdc00) kept = line[--got];
    count = WideCharToMultiByte(CP_UTF8, 0, line, (int)got, bytes, sizeof bytes, NULL, NULL);
    at = 0;
    return count > 0 ? (unsigned char)bytes[at++] : zy_win_fgetc(in);
}

static UINT previous;

static void restore(void)
{
    fflush(stdout);
    SetConsoleOutputCP(previous);
}

/* Zyron печатает UTF-8. Без этого русский текст в консоли превращается в кракозябры. */
__attribute__((constructor)) static void use_utf8(void)
{
    previous = GetConsoleOutputCP();
    if (previous && previous != CP_UTF8 && SetConsoleOutputCP(CP_UTF8)) atexit(restore);
}
