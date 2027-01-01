# Scuba Dive — Game Design Document

**Wersja:** 0.2 | **Data:** 2027-01-01
**Status:** migracja do PWA rozpoczęta; opis pełnej gry pozostaje celem projektowym
**Nazwa robocza:** Scuba Dive

## 1. Wizja i cel

Podwodna gra przygodowa łącząca eksplorację, zagadki logiczne, crafting, walkę i poszukiwanie skarbów. Gracz steruje nurkiem, przemierza połączone ekrany oceanicznego świata, odkrywa zatopione galery i ich wnętrza, odzyskuje artefakty oraz otwiera wcześniej niedostępne obszary. Postępy wynikają przede wszystkim z odkrywania świata, zdobywania wiedzy i konstruowania wyposażenia.

**Priorytet:** dokończyć grę jako PWA, korzystając z istniejących grafik, przedmiotów i sylwetki nurka z projektu Unity. Zachować proporcje postaci względem tła i spójność stylistyki. Projekt Unity jest źródłem materiałów, nie środowiskiem uruchomieniowym nowej gry.

### Filary rozgrywki

- Eksploracja połączonych ekranów i powrót do wcześniej odwiedzonych lokacji.
- Zagadki wykorzystujące przedmioty, obserwację, szyfry i mechanizmy.
- Crafting: łączenie znalezionych komponentów w użyteczne wyposażenie.
- Walka, unikanie, odstraszanie i obserwacja podwodnych drapieżników.
- Odkrywanie wraków, skarbów, map i historii oceanu.
- Zarządzanie tlenem, zdrowiem i zasobami bez nadmiernej frustracji.

## 2. Pętla rozgrywki

1. Przygotuj wyposażenie i wybierz kierunek wyprawy.
2. Przepłyń do połączonej lokacji.
3. Eksploruj, zbieraj komponenty i odczytuj wskazówki.
4. Rozwiąż zagadkę, pokonaj lub omiń zagrożenie.
5. Otwórz skrytkę lub przejście, zdobądź skarb albo nową informację.
6. Zbuduj lub ulepsz przedmiot, który umożliwia dalszą ekspansję.
7. Wróć do bezpiecznej strefy albo podejmij kolejne ryzyko.

## 3. Świat i ekranowa nawigacja

Zakładamy świat 2D z dyskretnymi ekranami; faktyczny sposób renderowania, kamerę i sterowanie należy ustalić na podstawie kodu Unity. Przejścia powinny być czytelne i zachowywać kierunek ruchu nurka. Każdy ekran ma stabilny identyfikator, połączenia, punkty wejścia, obiekty interaktywne i stan trwały.

### Proponowane regiony (docelowo około 40–60 ekranów)

| Region | Ekrany orientacyjnie | Zawartość |
|---|---:|---|
| Baza / płytkie wody | 5 | Nauka sterowania, wyposażenie, powrót i zapasy |
| Rafa koralowa | 6 | Komponenty, wskazówki, bezpieczniejsze przejścia |
| Cmentarzysko galer | 10 | Pokłady, kajuty, ładownie, skarbce i dzienniki |
| Terytorium drapieżników | 6 | Rekiny, orki, alternatywne ścieżki |
| Głębinowe jaskinie | 7 | Ciemność, prądy, szczeliny, minerały |
| Podwodne ruiny i świątynia | 8 | Mechanizmy, symbole, archeologiczne wskazówki |
| Zatopione miasto | 8 | Rozbudowane zagadki, finałowa tajemnica |
| **Razem** | **50** | Cel orientacyjny, nie obowiązkowy zakres pierwszego wydania |

Połączenia przykładowe:

```mermaid
flowchart TD
    B[Baza] <--> R[Rafa]
    R <--> W[Cmentarzysko galer]
    R <--> D[Terytorium drapieżników]
    W <--> H[Ładownie i kajuty]
    W <--> J[Jaskinie]
    D <--> J
    H <--> S[Podwodne ruiny]
    J <--> S
    S <--> M[Zatopione miasto]
```

Mechanizmy dostępu: zamknięte włazy, zablokowane przejścia, zbyt duża głębokość, brak światła, gęste przeszkody, silny prąd, brak narzędzia lub wskazówki. Skróty odblokowane od drugiej strony ograniczają żmudne powroty.

## 4. Gracz i interakcje

- Pływanie w poziomie i pionie; płynne przyspieszanie i hamowanie dopasowane do istniejącego sterowania.
- Wykrywanie przedmiotów, interakcja ze skrzyniami, zamkami, mechanizmami i drzwiami.
- Tlen, zdrowie, obrażenia, wyraźne ostrzeżenia i punkty uzupełniania zasobów.
- Ekwipunek, szybki wybór narzędzia, podgląd receptur i dziennik wskazówek.
- Możliwe ulepszenia: pojemność tlenu, oświetlenie, odporność, mobilność, narzędzia.
- Po porażce gracz wraca do sensownego punktu kontrolnego; konsekwencje nie mogą definitywnie blokować fabuły.
- Sterowanie i balans zostaną ustalone po audycie istniejącego kontrolera.

## 5. Zagadki logiczne

| Typ | Przykład | Nagroda / skutek |
|---|---|---|
| Szyfr | Księga kapitana zawiera wskazówkę do kodu zamka | Dostęp do kajuty |
| Symbole | Znaleziska na kilku ekranach określają kolejność znaków | Otwarcie kamiennych wrót |
| Mechanika | Uzupełnienie brakującej przekładni i ustawienie zaworów | Otwarcie włazu |
| Crafting | Zbudowanie klucza z części rozproszonych po wrakach | Otwarcie skarbca |
| Optyka | Skierowanie światła na oznaczone receptory | Ukryta komnata |
| Mapa | Połączenie fragmentów mapy, odczytanie punktów orientacyjnych | Nowa lokacja |
| Sekwencja | Uruchomienie mechanizmów w odpowiedniej kolejności | Odblokowanie przejścia |
| Przestrzeń | Przesunięcie obiektów umożliwiające przepłynięcie | Alternatywna droga |

### Zasady projektowania

- Rozwiązanie musi być możliwe do wywnioskowania z informacji dostępnych w grze.
- Wskazówki mogą znajdować się na innych ekranach, ale dziennik ułatwia ich ponowne odczytanie.
- Unikać stałego blokowania gracza przez utratę kluczowych komponentów.
- Błędne próby nie powinny usuwać nieodnawialnych przedmiotów; zagadka musi być resetowalna, jeśli może utknąć.
- Zagadki pod presją czasu pojawiają się dozowanie; podstawowe zagadki pozwalają na spokojne myślenie.
- Podpowiedzi opcjonalne, najlepiej stopniowane.
- Każda zagadka ma ID, warunki aktywacji, stan, rozwiązanie, nagrodę i zależności.

## 6. Ekwipunek i crafting

Przedmioty: komponenty, narzędzia, wyposażenie, klucze fabularne, skarby, wskazówki oraz materiały eksploatacyjne. Najpierw przegląd istniejących definicji, potem ich uzupełnianie.

| Receptura przykładowa | Skutek |
|---|---|
| Lina + metalowy hak | Kotwiczka umożliwiająca manipulację obiektami |
| Bateria + żarówka + obudowa | Latarka do ciemnych obszarów |
| Grot + rurka + mechanizm | Harpun jako wyposażenie do walki w grze |
| Fragmenty mechanizmu + koło zębate | Klucz mechaniczny |
| Butla + zawór + regulator | Ulepszony aparat tlenowy |

Receptury powinny być definiowane jako dane, z listą składników, ilościami, wynikiem i ewentualnym warunkiem odkrycia. Operacja craftingu jest atomowa: albo zużywa wymagane składniki i tworzy produkt, albo nie zmienia ekwipunku.

## 7. Przeciwnicy i walka

| Typ | Zachowanie w grze |
|---|---|
| Rekiny | Patrol, wykrycie, pościg, atak, powrót do terytorium |
| Orki | Rzadsze, dynamiczne zagrożenie; zmiana kierunku i silne ataki |
| Murena | Zasadzka ze szczelin i wraków |
| Meduzy | Mobilne zagrożenie przestrzenne, zachęcające do omijania |
| Inne drapieżniki | Nowe typy dobrane do istniejącej biblioteki i balansu |

Walka opiera się na odczytywaniu sygnałów ataku, dystansie, unikach, narzędziach i wykorzystaniu otoczenia. Nie każdy przeciwnik musi zostać zabity: możliwe są ucieczka, ukrycie i alternatywna trasa. AI ma czytelne stany, przewidywalne reguły i ograniczenia pościgu. Gatunki i ekologia mają charakter fikcyjnej mechaniki gry.

## 8. Fabuła i skarby

Robocza propozycja: nurek odkrywa ślady dawnej ekspedycji, której dzienniki i fragmenty mapy prowadzą od cmentarzyska galer do tajemniczych ruin. Kolejne znaleziska ujawniają historię miejsca. Skarby mogą służyć kolekcjonowaniu, rozwojowi wyposażenia lub odblokowywaniu zadań. Nie każdy skarb ma wartość wyłącznie pieniężną.

Wątek fabularny oraz nazwy lokacji są propozycją do dopasowania po zapoznaniu się z projektem.

## 9. Architektura rozgrywki — dawne założenia Unity

Poniższy podział odpowiedzialności pozostaje użyteczny, ale wzmianki o klasach, komponentach i ScriptableObject dotyczą starszego projektu Unity. Implementacja docelowa znajduje się w PWA w tym repozytorium i używa HTML, CSS oraz JavaScript. Stan gry jest obecnie zapisywany lokalnie w przeglądarce.

Najpierw zinwentaryzować istniejące klasy, komponenty, sceny, prefaby, identyfikatory i zależności. Rozszerzać aktualny model zamiast powielać systemy. Rozważyć następujące odpowiedzialności:

| Obszar | Odpowiedzialność |
|---|---|
| Player | Sterowanie, interakcje, statystyki, stan nurka |
| World / Room | Rejestr ekranów, przejścia, pozycje wejścia |
| Inventory | Przedmioty, liczebność, operacje dodawania i usuwania |
| Crafting | Receptury, walidacja składników i tworzenie rezultatów |
| Puzzle | Stan zagadek, reguły, warunki, zdarzenia rozwiązania |
| Enemy | Percepcja, stany AI, ataki, zdrowie |
| Progression | Warunki dostępu, odblokowania, ulepszenia |
| Persistence | Zapis gracza, świata, ekwipunku i zagadek |
| UI / Audio | HUD, interfejs, komunikaty, efekty i dźwięk |

Jeżeli pasuje do istniejącej architektury, stosować ScriptableObject dla statycznych definicji przedmiotów, receptur, przeciwników i lokacji; stan konkretnej rozgrywki trzymać oddzielnie. Stabilne ID niezależne od nazw obiektów. Oddzielić logikę domenową od prezentacji tam, gdzie ułatwia testowanie.

### Zapis gry

Zapisywać pozycję/ekran gracza, zdrowie i tlen, przedmioty, odkryte receptury, rozwiązane zagadki, otwarte zamki, zdobyte skarby, odblokowane przejścia i istotne zmiany świata. Format wersjonowany; operacje zapisu odporne na przerwanie. Zapis i odczyt nie powinny dublować nagród ani odtwarzać już zebranych obiektów.

## 10. Pierwszy grywalny wycinek (vertical slice)

Proponowany zakres: 8 połączonych ekranów, zanim zaczniemy masowo tworzyć lokacje.

1. Baza nurka — start, uzupełnienie tlenu.
2. Rafa — proste zbieranie przedmiotów, wskazówka.
3. Zewnętrze wraku — pierwszy przeciwnik i zamknięte wejście.
4. Pokład — komponent i wskazówka do szyfru.
5. Kajuta — zamek logiczny.
6. Ładownia — komponent mechaniczny, skarb.
7. Jaskinia — ciemna ścieżka dostępna po stworzeniu latarki.
8. Skarbiec — zagadka wieloetapowa oraz nagroda końcowa.

Minimalna demonstracja: przejścia między ekranami, sterowanie, interakcje, co najmniej trzy zagadki różnego typu, trzy receptury, dwa typy zagrożeń, zdobycie skarbu i zapis/odczyt postępu. Liczby są propozycją, zależną od stanu projektu.

## 11. Plan przejęcia projektu

### Etap 0 — dostęp do źródeł i audyt
- Starszy projekt Unity jest dostępny lokalnie w `../scubadive/scuba_dive` względem tego repozytorium.
- Grafiki użyte w PWA zostały skopiowane do `assets/`; skrypt `tools/migrate_assets.py` pozwala ponowić ich ekstrakcję.
- Wykonano wstępny przegląd scen, skryptów i grafik. Przed publiczną dystrybucją potwierdzić prawa do użytych zasobów.
- Utrzymywać backlog PWA na podstawie różnic między prototypem a tym dokumentem.
- Nie dołączać automatycznie generowanych katalogów Library, Temp, Logs, obj, .vs, Build/Builds; usunąć sekrety.

### Etap 1 — fundamenty
- Uruchomienie oraz stabilizacja PWA w przeglądarce.
- System ekranów, interakcji i trwałego stanu; rozwijanie istniejącego kodu PWA.
- Testy logiki i testy pełnej ścieżki rozgrywki w przeglądarce.

### Etap 2 — pierwszy wycinek
- Stworzenie spójnego fragmentu świata na bazie istniejących assetów.
- Ekwipunek, crafting, zagadki, walka, skarby i zapis.
- Test pełnej ścieżki od rozpoczęcia do nagrody i ponownego załadowania gry.

### Etap 3 — zawartość świata
- Rozbudowa regionami, zróżnicowane zagadki, przeciwnicy, połączenia i opowieść.
- Wprowadzać nowe grafiki tylko w zgodzie z aktualną stylistyką; stosować legalne, posiadane lub oryginalnie tworzone zasoby.

### Etap 4 — dopracowanie
- Balans tlenu i walki, dostępność, UI, efekty wizualne, dźwięk.
- Profilowanie i optymalizacja; publikacja PWA przez HTTPS.
- Testy regresji, rozgrywki, integralności zapisu i dostępności wszystkich wymaganych lokacji.

## 12. Kryteria akceptacji i zasady współpracy

- PWA uruchamia się przez lokalny serwer HTTP i po publikacji przez HTTPS; brak nowych błędów w konsoli podczas testowanego scenariusza.
- Nie niszczyć oryginalnego projektu Unity. Zmiany wprowadzać iteracyjnie i commitować do repozytorium GitHub.
- Wszystkie wymagane ekrany i zagadki są osiągalne; przejścia działają w obu kierunkach, jeżeli projekt nie przewiduje inaczej.
- Nie można utracić przedmiotu fabularnego w sposób uniemożliwiający dalszą grę.
- Crafting działa zgodnie z ilościami, zapis/odczyt nie powiela skarbów.
- Opis każdej iteracji obejmuje zmienione pliki, sposób testowania i znane ograniczenia.
- Wyraźnie odróżniać weryfikację kodu od faktycznego uruchomienia i obejrzenia gry w przeglądarce.

## 13. Otwarte decyzje

Platforma docelowa została ustalona jako PWA. Do rozstrzygnięcia pozostają poziom trudności, pełny zakres zawartości pierwszego wydania oraz sposób publikacji strony.

**Stan migracji:** w repozytorium jest pierwszy grywalny wycinek PWA z czterema miejscami, animowanym nurkiem w żółtym skafandrze, grafikami przedmiotów, pływaniem, ekwipunkiem, tlenem i zapisem w IndexedDB. Pełny zakres opisany wyżej nie jest jeszcze zrealizowany.
