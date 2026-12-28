/* Установщик Zyron для текущего пользователя, без прав администратора.
 *   zyron-…-windows-x64.exe              установить или обновить
 *   zyron-…-windows-x64.exe /uninstall   удалить */
#define UNICODE
#include <windows.h>
#include <stdbool.h>
#include <stdlib.h>
#include <wchar.h>

static WCHAR dir[1024], exe[1100];

static int say(UINT kind, const WCHAR *text)
{
    return MessageBoxW(NULL, text, L"ZYRON", kind);
}

static bool same_dir(const WCHAR *item, size_t n)
{
    while (n && item[n - 1] == L'\\') n--;
    return n == wcslen(dir) && _wcsnicmp(item, dir, n) == 0;
}

/* Убирает папку Zyron из PATH пользователя и, если нужно, дописывает её в конец.
 * Остальные записи и вид значения не меняются. */
static bool update_path(bool add)
{
    HKEY key;
    DWORD type = REG_EXPAND_SZ, size = 0;
    if (RegCreateKeyExW(HKEY_CURRENT_USER, L"Environment", 0, NULL, 0,
                        KEY_READ | KEY_WRITE, NULL, &key, NULL)) return false;
    LONG status = RegQueryValueExW(key, L"Path", NULL, &type, NULL, &size);
    bool ok = status == ERROR_FILE_NOT_FOUND ||
              (status == ERROR_SUCCESS && (type == REG_SZ || type == REG_EXPAND_SZ));
    WCHAR *old = calloc(size + 2 * sizeof(WCHAR), 1);
    WCHAR *new = calloc(size + sizeof dir + 4 * sizeof(WCHAR), 1);
    ok = ok && old && new &&
         (status != ERROR_SUCCESS ||
          RegQueryValueExW(key, L"Path", NULL, NULL, (BYTE *)old, &size) == ERROR_SUCCESS);
    if (ok) {
        bool present = false;
        for (const WCHAR *p = old; *p;) {
            size_t n = wcscspn(p, L";");
            bool ours = same_dir(p, n);
            present |= ours;
            if (n && !ours) {
                if (*new) wcscat(new, L";");
                wcsncat(new, p, n);
            }
            p += n;
            if (*p) p++;
        }
        if (add != present) {
            if (add) {
                if (*new) wcscat(new, L";");
                wcscat(new, dir);
            }
            ok = RegSetValueExW(key, L"Path", 0, type, (const BYTE *)new,
                                (DWORD)((wcslen(new) + 1) * sizeof(WCHAR))) == ERROR_SUCCESS;
            DWORD_PTR ignored;
            SendMessageTimeoutW(HWND_BROADCAST, WM_SETTINGCHANGE, 0, (LPARAM)L"Environment",
                                SMTO_ABORTIFHUNG, 3000, &ignored);
        }
    }
    free(old);
    free(new);
    RegCloseKey(key);
    return ok;
}

static bool copy_program(void)
{
    HRSRC found = FindResourceW(NULL, L"ZYRON_EXE", (LPCWSTR)RT_RCDATA);
    HGLOBAL loaded = found ? LoadResource(NULL, found) : NULL;
    const void *bytes = loaded ? LockResource(loaded) : NULL;
    if (!bytes) return false;
    /* Сначала во временный файл: неудачная запись не испортит прежнюю версию. */
    WCHAR temp[1200];
    _snwprintf(temp, 1200, L"%ls.new", exe);
    HANDLE file = CreateFileW(temp, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);
    if (file == INVALID_HANDLE_VALUE) return false;
    DWORD size = SizeofResource(NULL, found), written = 0;
    bool ok = WriteFile(file, bytes, size, &written, NULL) && written == size;
    CloseHandle(file);
    ok = ok && MoveFileExW(temp, exe, MOVEFILE_REPLACE_EXISTING);
    if (!ok) DeleteFileW(temp);
    return ok;
}

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE previous, PWSTR arguments, int show)
{
    (void)instance, (void)previous, (void)show;
    WCHAR base[900];
    DWORD n = GetEnvironmentVariableW(L"LOCALAPPDATA", base, 900);
    if (n == 0 || n >= 900) {
        say(MB_ICONERROR, L"Не удалось найти папку пользователя.");
        return 1;
    }
    _snwprintf(dir, 1024, L"%ls\\Programs", base);
    WCHAR parent[1024];
    wcscpy(parent, dir);
    wcscat(dir, L"\\zyron");
    _snwprintf(exe, 1100, L"%ls\\zyron.exe", dir);

    if (wcsstr(arguments, L"/uninstall")) {
        if (say(MB_YESNO | MB_ICONQUESTION, L"Удалить ZYRON?") != IDYES) return 0;
        bool gone = DeleteFileW(exe) || GetLastError() == ERROR_FILE_NOT_FOUND ||
                    GetLastError() == ERROR_PATH_NOT_FOUND;
        if (!gone) {
            say(MB_ICONERROR, L"Не удалось удалить zyron.exe. Закройте запущенные программы на ZYRON и попробуйте ещё раз.");
            return 1;
        }
        RemoveDirectoryW(dir);
        if (!update_path(false)) {
            say(MB_ICONWARNING, L"Программа удалена, но папку не получилось убрать из PATH.");
            return 1;
        }
        say(MB_ICONINFORMATION, L"ZYRON удалён.");
        return 0;
    }

    if (say(MB_YESNO | MB_ICONQUESTION,
            L"Установить ZYRON " ZYRON_VERSION L" для вашей учётной записи?\n\n"
            L"Будет скопирован zyron.exe, и команда zyron добавится в PATH.") != IDYES) return 0;
    CreateDirectoryW(parent, NULL);
    CreateDirectoryW(dir, NULL);
    if (!copy_program()) {
        say(MB_ICONERROR, L"Не удалось скопировать zyron.exe. Закройте запущенные программы на ZYRON и попробуйте ещё раз.");
        return 1;
    }
    if (!update_path(true)) {
        say(MB_ICONERROR, L"Программа скопирована, но команду zyron не получилось добавить в PATH.");
        return 1;
    }
    say(MB_ICONINFORMATION,
        L"Готово!\n\nОткройте новый терминал и напишите:\n\n    zyron run main.zy\n\n"
        L"Если открыт VS Code, закройте все его окна и откройте снова.");
    return 0;
}
