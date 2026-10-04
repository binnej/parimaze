import os
import json
import subprocess
import sys
import pandas as pd
import numpy as np

def main():
    base_dir = os.getcwd()
    all_data = []
    
    # We houden bij hoeveel bestanden we per leerling vinden voor de statistiek
    file_counts = {}

    student_folders = [d for d in os.listdir(base_dir) 
                      if os.path.isdir(os.path.join(base_dir, d)) 
                      and not d.startswith('.')]

    if not student_folders:
        print("Geen leerling-mappen gevonden.")
        return

    for folder in student_folders:
        folder_path = os.path.join(base_dir, folder)
        
        # We tellen de json bestanden (behalve de _decrypt varianten)
        json_files = [f for f in os.listdir(folder_path) 
                      if f.endswith('.json') and not f.endswith('_decrypt.json')]
        
        if not json_files:
            continue
            
        file_counts[folder] = len(json_files)

        for file_name in json_files:
            file_path = os.path.join(folder_path, file_name)
            try:
                result = subprocess.run(
                    [sys.executable, 'lees_doolhof.py', '--json', file_path],
                    capture_output=True,
                    text=True,
                    check=True,
                    encoding='utf-8'
                )

                decrypted_content = json.loads(result.stdout)
                row_data = {'leerling_naam': folder}
                row_data.update(decrypted_content)
                all_data.append(row_data)

                # Sla gedecrypteerd bestand op
                new_file_name = f"{os.path.splitext(file_name)[0]}_decrypt.json"
                new_file_path = os.path.join(folder_path, new_file_name)
                with open(new_file_path, 'w', encoding='utf-8') as f:
                    json.dump(decrypted_content, f, indent=2, ensure_ascii=False)

            except Exception as e:
                print(f"    [FOUT] {folder}/{file_name}: {e}")

    if not all_data:
        print("Geen data gevonden.")
        return

    # --- STATISTIEKEN ---
    counts = list(file_counts.values())
    median_val = np.median(counts)
    outliers = [name for name, count in file_counts.items() if count != median_val]

    print("\n" + "="*30)
    print("STATISTIEKEN BESTANDEN")
    print("="*30)
    print(f"Mediaan aantal bestanden per leerling: {median_val}")
    if outliers:
        print(f"Leerlingen met afwijkend aantal: {', '.join(outliers)}")
    else:
        print("Alle leerlingen hebben een gelijk aantal bestanden.")
    print("="*30 + "\n")

    # --- EXCEL GENERATIE ---
    df = pd.json_normalize(all_data)
    cols = ['leerling_naam'] + [c for c in df.columns if c != 'leerling_naam']
    df = df[cols]

    output_excel = "samenvatting_doolhof.xlsx"
    
    try:
        # Gebruik XlsxWriter engine voor tabel-opmaak
        writer = pd.ExcelWriter(output_excel, engine='xlsxwriter')
        df.to_excel(writer, index=False, sheet_name='Samenvatting')

        workbook  = writer.book
        worksheet = writer.sheets['Samenvatting']

        # Voeg een tabel toe (AutoFilter en Styling)
        (max_row, max_col) = df.shape
        column_settings = [{'header': column} for column in df.columns]
        
        worksheet.add_table(0, 0, max_row, max_col - 1, {
            'columns': column_settings,
            'style': 'Table Style Medium 9'
        })

        # Pas de kolombreedte aan voor leesbaarheid
        for i, col in enumerate(df.columns):
            worksheet.set_column(i, i, len(str(col)) + 5)

        writer.close()
        print(f"Succes! Samenvatting (als tabel) geschreven naar: {output_excel}")

    except PermissionError:
        print(f"FOUT: Kan '{output_excel}' niet schrijven. Sluit het Excel-bestand eerst!")
    except Exception as e:
        print(f"FOUT bij Excel maken: {e}")

if __name__ == "__main__":
    main()
