# Scuba Dive — migracja do PWA

Pierwszy grywalny wycinek działa jako strona PWA w przeglądarce. Nie wymaga Unity ani instalowania bibliotek JavaScript. Starszy projekt Unity pozostaje źródłem oryginalnych grafik; ten katalog zawiera już ich kopie potrzebne grze.

## Uruchomienie lokalne

W tym katalogu uruchom:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Otwórz `http://127.0.0.1:8765`. W przeglądarce obsługującej PWA możesz zainstalować stronę jako aplikację. Po pierwszym pełnym załadowaniu plików działa także bez połączenia. Docelowo stronę należy opublikować przez HTTPS.

## Sterowanie i aktualny zakres

- WASD lub strzałki: pływanie. Na ekranie dotykowym: przyciski kierunkowe.
- E lub dotykowe UŻYJ podnosi przedmiot i pozwala uzupełnić tlen w bazie.
- Harpun leży na środku rafy, nad kompasem. Po podniesieniu nurek od razu trzyma go w dłoni. Płyń w stronę tarczy i naciśnij F, spację lub dotykowy przycisk Strzał. Po strzale harpun przeładowuje się automatycznie. Bez harpuna spacja działa jak E.
- I otwiera ekwipunek i wstrzymuje walkę.
- Na rafie meduza ostrzega przed parzeniem, a w głębi płaszczka przed szarżą. Obie można pokonać harpunem lub w zwarciu. Pokonanie przeciwników zapisuje się w postępie gry.
- Przy wraku rekin ostrzega przed szarżą otwierając szczęki. Odpłyń w pionie lub uderz, gdy podpłynie. J to lewa pięść, K prawa, a L kopnięcie. Przytrzymaj L lub ekranowy przycisk kopnięcia przez 0,35 s, żeby wykonać kopnięcie z półobrotu w wyskoku. Możesz też kliknąć przyciski pod grą. Nurek przyjmuje pionową gardę przed ciosem. W trakcie ruchu możesz wybrać następny cios, by połączyć ataki w serię.
- Rekin ma 6 punktów zdrowia. Trafienie harpunem lub kopnięcie odbiera 2 punkty, cios pięścią 1 punkt. Wbite strzały pozostają w ciele rekina. Trzecie ugryzienie zabija nurka. W bazie odzyskasz zdrowie i tlen. Zachowujesz ekwipunek i postęp walki. Po zwycięstwie rekin pozostaje pokonany także po wczytaniu gry. Przy wraku wybierz „Walcz ponownie”, aby przywrócić rekina z pełnym zdrowiem i bez wbitych strzał.
- Na rafie zbierz kompas i dziennik. Otwórz ekwipunek i wybierz ikonę, żeby wyposażyć przedmiot. Ponowne kliknięcie go odłoży.
- Na dnie w Głębi siedzi kapitan ze skrzelami przy pustej skrzyni. Podpłyń i naciśnij E, żeby porozmawiać z nim po angielsku. Do rozmowy potrzebne jest połączenie z serwerem gry. Podejdź do skały od lewej i naciśnij E, by ją przesunąć. Naciśnij E ponownie, żeby zabrać odsłonięty młotek. Niektóre ryby oraz ośmiornica pływają samodzielnie.
- Płyń w prawo do wraku. Przy oświetlonym wejściu naciśnij E i poszukaj klucza. Wypłyń z kajuty przez lewą krawędź. Po prawej stronie wraku jest przejście do głębi.
- Gra zapisuje pozycję, tlen, zebrane przedmioty i wybór narzędzia w IndexedDB. Przy pierwszym uruchomieniu odczytuje poprzedni zapis z `localStorage`, które służy również jako zapis awaryjny.

Żółty nurek jest animowany w Canvas 2D przez `diver.js`. Rekin korzysta z oryginalnego `shark-2.png` skopiowanego do `assets/shark-2.png`. Animację ogona, płetwy i szczęki obsługuje `shark.js`. Grafiki tła i przedmiotów można ponownie wyodrębnić przez `tools/migrate_assets.py` z Pillow. Gra nie korzysta już z podglądu PSB.

Test logiki uruchom poleceniem `node tools/smoke.cjs`.

## Stan prac

Pozostały zagadki, crafting, kolejni przeciwnicy, więcej miejsc i fabuła. Pierwszy wycinek celuje w osiem połączonych ekranów opisanych w `Scuba_Dive_GDD.md`.

Zapis jest lokalny dla przeglądarki i urządzenia. Wyczyszczenie danych strony usuwa postęp.

Wdrożenie produkcyjne opisuje [konfiguracja GitHub Actions i Nginx](deploy/README.md).

Wejdź w **Tryb testowy** z linku pod grą lub otwórz adres z `?test=1`. Przycisk **Reset testowy** pojawi się u góry obok ekwipunku i po potwierdzeniu wyczyści zapis oraz rozmowę z kapitanem na tym urządzeniu.

