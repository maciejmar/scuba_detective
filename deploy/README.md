# Wdrożenie Scuba Detective

GitHub Actions testuje grę na pull requestach i po zmianach w `master`. Po włączeniu wdrożenia publikuje wyłącznie pliki PWA. Serwer `95.158.64.196` przyjmuje połączenie SSH na porcie `2222`. Każda wersja trafia do osobnego katalogu, a Nginx odczytuje wersję wskazaną przez link `current`. Po publikacji workflow sprawdza przez HTTPS identyfikator commitu.

## Przygotowanie serwera

1. Użyj dedykowanego konta SSH bez uprawnień administratora. Dodaj do jego `authorized_keys` publiczny klucz przeznaczony dla Actions. Nadaj temu kontu prawo zapisu wyłącznie do katalogu wdrożenia, np. `/var/www/scuba-detective`. Nginx musi mieć prawo do odczytu plików i przejścia przez katalogi.
2. Ustaw katalog dokumentów subdomeny na `/var/www/scuba-detective/current`. Gdy zarządzasz bezpośrednio Nginx, użyj [szablonu hosta](nginx.conf) i zweryfikuj konfigurację poleceniem `sudo nginx -t` przed przeładowaniem. Jeżeli wybierzesz inny katalog, zmień zarówno konfigurację Nginx, jak i zmienną `DEPLOY_ROOT`.
3. Włącz certyfikat obejmujący `scuba-detective.webaby.io`. W panelu użyj opcji Let's Encrypt. Przy Nginx z Certbotem użyj `sudo certbot --nginx -d scuba-detective.webaby.io` po włączeniu hosta HTTP. Jeśli katalog `current` jeszcze nie istnieje, strona może odpowiadać 404 do pierwszego wdrożenia.

## Ustawienia GitHuba

W **Settings → Secrets and variables → Actions** dodaj:

| Rodzaj | Nazwa | Wartość |
| --- | --- | --- |
| Variable | `DEPLOY_USER` | Nazwa dedykowanego konta SSH |
| Variable | `DEPLOY_ROOT` | Katalog bazowy, np. `/var/www/scuba-detective` |
| Secret | `DEPLOY_SSH_KEY` | Prywatny klucz dedykowany tylko temu wdrożeniu |
| Secret | `DEPLOY_KNOWN_HOSTS` | Zweryfikowany wpis `[95.158.64.196]:2222 typ_klucza klucz_publiczny_serwera` |
| Variable | `DEPLOY_ENABLED` | `true` po przygotowaniu serwera i poprawnego HTTPS |

Klucz hosta zweryfikuj w konsoli serwera lub panelu dostawcy. Nie przesyłaj klucza prywatnego w komunikatorze. Następnie w zakładce **Actions → Scuba Detective CI/CD** uruchom workflow z gałęzi `master`. Kolejne zmiany w tej gałęzi wdrożą się automatycznie.

Do ręcznego cofnięcia na serwerze wskaż w `current` wybrany poprzedni katalog z `releases`. Poprzednie wydania pozostają na serwerze do ręcznego uporządkowania.
