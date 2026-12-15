# Strona inwestycji mieszkaniowej

Strona osiedla Kwartał Lniany w Łodzi, tak jak mógłby ją mieć deweloper: wybór mieszkania z elewacji i rzutów pięter, wyszukiwarka z filtrami, karta każdego mieszkania z ceną i historią zmian, jawność cen z plikami CSV i JSON, kalkulator kredytu, mapa okolicy i postęp budowy.

To projekt demonstracyjny. Inwestycja, deweloper Wątek Development, mieszkania, ceny i miejsca na mapie są fikcyjne, a formularze niczego nie wysyłają.

**Demo:** [kocpeel.github.io/osiedle-mieszkaniowe](https://kocpeel.github.io/osiedle-mieszkaniowe/)

![Strona główna](docs/strona-glowna.png)

## Co potrafi

- Wybór mieszkania z elewacji: po najechaniu na piętro widać liczbę wolnych mieszkań i cenę od, a kliknięcie otwiera rzut piętra w kolorach statusu. Z rzutu przechodzi się do karty mieszkania. Działa myszą, dotykiem i z klawiatury (strzałki i Enter). Na telefonie budynki przełącza się zakładkami.
- Wyszukiwarka: pokoje, metraż, cena, piętro, budynek, balkon, taras albo ogródek, strona świata i status. Sortowanie, widok kart albo tabeli i liczba wyników. Cały stan jest w adresie, więc link z filtrami można komuś wysłać.
- Ulubione zapisywane w przeglądarce i porównanie do trzech mieszkań obok siebie.
- Karta mieszkania: rzut rysowany z danych z wymiarami i metrażami pomieszczeń, róża wiatrów, lista pomieszczeń, cena i cena za metr, miejsce w garażu i komórka doliczane do ceny łącznej, wykres i tabela historii ceny, położenie na piętrze, podobne mieszkania i formularz z wpisanym numerem mieszkania. Wersja do druku to jednostronicowa karta A4, którą można zapisać jako PDF.
- Jawność cen: tabela wszystkich 88 lokali z historią zmian, data aktualizacji, ceny miejsc postojowych i komórek, opis zasad obowiązujących od 2025 roku oraz pliki CSV i JSON tworzone w przeglądarce. Pliki są przykładowym zestawieniem, nie mają oficjalnego formatu.
- Kalkulator kredytu z ratami równymi, harmonogramem rocznym i ceną przeniesioną z karty mieszkania. Wynik jest orientacyjny.
- Mapa okolicy w SVG z czasem dojścia do każdego miejsca i filtrem kategorii. Bez Google Maps i innych zewnętrznych widżetów.
- Oś czasu budowy z procentem postępu i dziennikiem budowy.
- Formularz umawiania prezentacji z terminami od jutra do 30 dni naprzód, bez niedziel, i godzinami zależnymi od dnia.

| Wybór piętra | Karta mieszkania na telefonie |
|---|---|
| ![Elewacja i rzut 3. piętra](docs/wybor-pietra.png) | ![Karta mieszkania A-3-07](docs/telefon-karta-mieszkania.png) |

## Dane

Wszystkie mieszkania powstają w jednym module, `src/assets/js/data.js`, z losowania z ustalonym ziarnem. Przy każdym wejściu na stronę i w testach dane są takie same. Rzuty mieszkań są budowane z kilku typów układów (`src/assets/js/geometry.js`), dopasowanych do szerokości lokalu i odbijanych lustrzanie. Cena za metr rośnie z piętrem, zależy od wielkości mieszkania, stron świata, widoku i przestrzeni zewnętrznej. Miejsca postojowe i komórki są płatne osobno.

Rzuty, elewacje, plan osiedla, mapa, wykresy i ikony są rysowane w SVG z tych samych danych.

## Technologie

| Warstwa | Narzędzia |
|---|---|
| Strona | HTML, CSS i JavaScript w modułach, bez frameworka |
| Budowanie | Własny skrypt w Node.js bez zależności: wspólny szablon, nagłówek i stopka, rysunki i tabele generowane z danych, mapa strony |
| Testy | `node:test` dla danych, rzutów, filtrów, cen, plików CSV i JSON oraz kredytu, Playwright w Microsoft Edge dla całej strony |
| Hosting | GitHub Pages, publikacja przez GitHub Actions |

Czcionki Instrument Serif, Hanken Grotesk i IBM Plex Mono są na licencji SIL Open Font License i są hostowane razem ze stroną (tylko znaki łacińskie z polskimi), więc przeglądarka nie łączy się z serwerami Google. Teksty licencji są w `src/assets/fonts/`.

## Uruchomienie

Potrzebny jest Node.js 22 lub nowszy. Budowanie nie wymaga instalowania pakietów.

```powershell
npm run build
npm start
```

Strona działa wtedy pod adresem <http://localhost:4173>.

## Testy

```powershell
npm test
npm install
npm run e2e
```

- `npm test` sprawdza dane (powtarzalność, metraże, ceny rosnące z piętrem), geometrię rzutów (suma pomieszczeń równa metrażowi, brak nakładania), filtry, sortowanie i stan w adresie, ceny z dodatkami, historię cen, pliki CSV i JSON, kredyt, formularze, mapę i postęp budowy.
- `npm run e2e` przechodzi w zainstalowanym Microsoft Edge drogę od elewacji przez rzut piętra do karty mieszkania, filtry i link z filtrami, dodatki na karcie, porównanie, pobieranie CSV i JSON, mapę i formularz. Sprawdza też brak błędów w konsoli i nieudanych żądań, brak przewijania w bok przy szerokości 375 px i zapisuje zrzuty ekranu w `docs/`. Zamiast Edge można użyć Chrome: `$env:BROWSER_CHANNEL = "chrome"; npm run e2e`.
- `npm run og` odświeża obrazek do udostępniania, `src/assets/og.jpg`.

Na GitHubie `npm test` uruchamia się przy każdym wypchnięciu kodu, a strona publikuje się potem na GitHub Pages. Test w przeglądarce uruchamia się lokalnie, bo potrzebuje zainstalowanego Edge.

## Struktura

```text
src/pages/       treść podstron
src/partials/    nagłówek, stopka, wybór z elewacji, porównanie
src/assets/js/   dane, rzuty, rysunki SVG, filtry, ceny, kredyt i skrypty podstron
src/assets/css/  wygląd strony i rysunków
scripts/         budowanie, lokalny serwer i obrazek do udostępniania
tests/           testy logiki
e2e/             test w przeglądarce
docs/            zrzuty ekranu
```

## Zdjęcia

Zdjęcia pochodzą z serwisu Unsplash i są używane zgodnie z licencją Unsplash. Są poglądowe i nie przedstawiają tej inwestycji. Lista z linkami jest na stronie [Kontakt](https://kocpeel.github.io/osiedle-mieszkaniowe/kontakt.html#projekt), a opisy w pliku `zdjecia.json`.
