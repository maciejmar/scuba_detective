# Wdrożenie Scuba Detective

GitHub Actions testuje grę na pull requestach i po zmianach w `master`. Po włączeniu wdrożenia publikuje wyłącznie pliki PWA. Serwer `95.158.64.196` przyjmuje połączenie SSH na porcie `2222`. Każda wersja trafia do osobnego katalogu, a Nginx odczytuje wersję wskazaną przez link `current`. Po publikacji workflow sprawdza przez HTTPS identyfikator commitu.

## Przygotowanie serwera

1. Umieść `ssh-publish.sh` oraz `install-release.sh` w jednym prywatnym katalogu konta wdrożeniowego. Dodaj do jego `authorized_keys` dedykowany klucz Actions z opcjami `restrict,command="/bin/bash /pełna/ścieżka/ssh-publish.sh"`. Klucz przyjmuje wyłącznie paczkę statycznych plików gry i nie otwiera powłoki. Konto musi mieć prawo zapisu do `/var/www/scuba-detective`, a Nginx musi móc odczytać wydanie.
2. Ustaw katalog dokumentów subdomeny na `/var/www/scuba-detective/current`. Gdy zarządzasz bezpośrednio Nginx, użyj skryptu konfiguracji HTTPS opisanego niżej. Jeżeli wybierzesz inny katalog, zmień go zarówno w konfiguracji Nginx, jak i w serwerowym skrypcie `ssh-publish.sh`.
3. Skonfiguruj HTTPS zgodnie z poniższą instrukcją. Jeśli katalog `current` jeszcze nie istnieje, strona może odpowiadać 404 do pierwszego wdrożenia.

## Certbot i automatyczne odnawianie

Konfiguracja używa wspólnych portów 80 i 443, tak jak host `ai-cost.webaby.io`. Port 80 obsługuje wyzwania ACME z `/var/www/html` i przekierowanie na HTTPS. Na porcie 443 Nginx serwuje pliki PWA bez dodatkowego procesu lub portu aplikacji.

Na serwerze z Nginx i Certbotem z APT skopiuj katalog `deploy/` i uruchom skrypt przez SSH na porcie 2222:

```bash
sudo bash deploy/enable-https.sh
```

Skrypt włącza [host HTTP do walidacji](nginx-acme.conf), wystawia certyfikat w trybie `webroot` i aktywuje [host HTTPS](nginx.conf). Weryfikuje składnię Nginx, włącza `certbot.timer` i uruchamia próbne odnowienie tej subdomeny. [Hook odnowienia](reload-nginx-on-renewal.sh) przeładowuje Nginx po odnowieniu certyfikatu gry. Port 80 musi pozostać dostępny publicznie dla walidacji HTTP-01.

Gdy host jest gotowy, odpowiedź `curl -I https://scuba-detective.webaby.io/` ma przejść walidację TLS bez dodatkowych flag. Strona może zwrócić 404 do pierwszego wdrożenia plików gry.

## Ustawienia GitHuba

W **Settings → Secrets and variables → Actions** dodaj:

| Rodzaj | Nazwa | Wartość |
| --- | --- | --- |
| Variable | `DEPLOY_USER` | Nazwa dedykowanego konta SSH |
| Secret | `DEPLOY_SSH_KEY` | Prywatny klucz dedykowany tylko temu wdrożeniu |
| Secret | `DEPLOY_KNOWN_HOSTS` | Zweryfikowany wpis `[95.158.64.196]:2222 typ_klucza klucz_publiczny_serwera` |
| Variable | `DEPLOY_ENABLED` | `true` po przygotowaniu serwera i poprawnego HTTPS |

Klucz hosta zweryfikuj w konsoli serwera lub panelu dostawcy. Nie przesyłaj klucza prywatnego w komunikatorze. Następnie w zakładce **Actions → Scuba Detective CI/CD** uruchom workflow z gałęzi `master`. Kolejne zmiany w tej gałęzi wdrożą się automatycznie.

Do ręcznego cofnięcia na serwerze wskaż w `current` wybrany poprzedni katalog z `releases`. Poprzednie wydania pozostają na serwerze do ręcznego uporządkowania.

## Rozmowa z kapitanem

API kapitana jest oddzielną usługą użytkownika, ograniczoną do `127.0.0.1:8357`. Wysyła rozmowę wyłącznie do lokalnego Ollama z modelem `gemma3:latest`. Zapisuje numer odkrytego fragmentu, bez treści rozmów, w SQLite w `~/.local/state/scuba-captain/`. PWA przechowuje transkrypt w przeglądarce i dołącza do bieżącej wiadomości najwyżej cztery krótkie fragmenty niedawnej rozmowy, żeby model rozumiał nawiązania.

Umieść `server/captain.py` w `~/.local/lib/scuba-captain/` i `deploy/scuba-captain.service` w `~/.config/systemd/user/`. Uruchom `systemctl --user daemon-reload` oraz `systemctl --user enable --now scuba-captain.service`. Zmiany backendu wymagają ponownego skopiowania skryptu i restartu tej usługi. Przy istniejącym hoście HTTPS uruchom raz `sudo bash deploy/enable-captain-proxy.sh`, by włączyć publiczną ścieżkę API tylko dla subdomeny gry. Frontend nadal wdraża się przez GitHub Actions.
