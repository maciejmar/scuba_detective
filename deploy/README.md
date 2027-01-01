# Wdrożenie Scuba Detective

GitHub Actions testuje grę na pull requestach i po zmianach w `master`. Po włączeniu wdrożenia publikuje wyłącznie pliki PWA. Serwer `95.158.64.196` przyjmuje połączenie SSH na porcie `2222`. Każda wersja trafia do osobnego katalogu, a Nginx odczytuje wersję wskazaną przez link `current`. Po publikacji workflow sprawdza przez HTTPS identyfikator commitu.

## Przygotowanie serwera

1. Użyj dedykowanego konta SSH bez uprawnień administratora. Dodaj do jego `authorized_keys` publiczny klucz przeznaczony dla Actions. Nadaj temu kontu prawo zapisu wyłącznie do katalogu wdrożenia, np. `/var/www/scuba-detective`. Nginx musi mieć prawo do odczytu plików i przejścia przez katalogi.
2. Ustaw katalog dokumentów subdomeny na `/var/www/scuba-detective/current`. Gdy zarządzasz bezpośrednio Nginx, użyj [szablonu hosta](nginx.conf) i zweryfikuj konfigurację poleceniem `sudo nginx -t` przed przeładowaniem. Jeżeli wybierzesz inny katalog, zmień zarówno konfigurację Nginx, jak i zmienną `DEPLOY_ROOT`.
3. Skonfiguruj HTTPS zgodnie z poniższą instrukcją. Jeśli katalog `current` jeszcze nie istnieje, strona może odpowiadać 404 do pierwszego wdrożenia.

## Certbot i automatyczne odnawianie

Jeśli subdomeną zarządza panel hostingu, włącz w panelu Let's Encrypt dla `scuba-detective.webaby.io` razem z automatycznym odnawianiem. Jeżeli HTTPS obsługuje bezpośrednio Nginx na tym serwerze, wykonaj poniższe polecenia przez SSH na porcie 2222, na koncie z `sudo`. Host HTTP z tym `server_name` musi być aktywny i dostępny publicznie na porcie 80 dla walidacji HTTP-01.

```bash
sudo nginx -t
sudo certbot certificates
sudo certbot --nginx --redirect -d scuba-detective.webaby.io
sudo nginx -t
```

Jeśli Certbot nie jest jeszcze zainstalowany, użyj [instrukcji dla Nginx na Ubuntu](https://certbot.eff.org/instructions?ws=nginx&os=ubuntufocal). Jeśli certyfikat już istnieje i obejmuje subdomenę, wybierz jego ponowną instalację w Nginx.

Sprawdź, który timer dostarcza Twoja instalacja, i czy ma zaplanowane następne uruchomienie. Jeśli pakiet instalowany przez APT ma nieaktywny `certbot.timer`, włącz go poleceniem `sudo systemctl enable --now certbot.timer`. Instalacje Snap mogą używać `snap.certbot.renew.timer`. W przypadku instalacji używającej crona sprawdź dostarczone zadanie odnawiania.

```bash
systemctl list-timers --all | grep certbot
sudo certbot renew --cert-name scuba-detective.webaby.io --dry-run
curl -I https://scuba-detective.webaby.io/
```

Jeśli `certbot certificates` wyświetla inną nazwę certyfikatu, np. z przyrostkiem `-0001`, użyj jej w `--cert-name`. Sprawdzenie HTTPS ma przejść bez opcji `--insecure`. Certbot odnawia certyfikat na serwerze niezależnie od wdrożeń GitHub Actions.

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
