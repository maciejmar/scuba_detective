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
- E lub spacja: podnieś przedmiot / uzupełnij tlen w bazie. Na ekranie dotykowym: UŻYJ.
- I: ekwipunek.
- Trzy miejsca: rafa, wrak i głębia. Przepłyń do lewej lub prawej krawędzi, by zmienić miejsce.
- Pięć znajdziek, klucz otwierający drogę do głębi, tlen, zapis w `localStorage` i pamięć podręczna PWA.

Nurek pochodzi z podglądu oryginalnego pliku PSB. Ruch pływania jest animowany w przeglądarce. Tła i przedmioty pochodzą z oryginalnych PNG. Skrypt `tools/migrate_assets.py` odtwarza kopie grafik z podanej ścieżki projektu Unity; wymaga Pillow.

## Stan prac

To **początek migracji**, nie ukończona gra ze specyfikacji. Rozmiar nurka ustawiono na około 16% szerokości ekranu 1152 px na podstawie oryginalnego tła; proporcję trzeba jeszcze ocenić podczas gry. Pozostały między innymi dopracowane animacje kończyn, zagadki, crafting, przeciwnicy, więcej miejsc i fabuła. Pierwszy wycinek celuje w osiem połączonych ekranów opisanych w `Scuba_Dive_GDD.md`.

Zapis jest lokalny dla przeglądarki i urządzenia. Wyczyszczenie danych strony usuwa postęp.

