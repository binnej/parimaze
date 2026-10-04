import os
import json
import pandas as pd
from pathlib import Path

def convert_json_to_excel():
    """
    Convert JSON files from directories to a single Excel file.
    Each directory represents a student, and the JSON file contains student data.
    """
    
    # Get all directories in current working directory
    directories = [d for d in os.listdir('.') if os.path.isdir(d)]
    
    # Create a list to hold all student data
    all_student_data = []
    
    # Process each directory
    for directory in directories:
        # Look for JSON file in directory
        directory_path = Path(directory)
        json_files = list(directory_path.glob('*.json'))
        
        if json_files:
            # Assume first JSON file is the one we want
            json_file = json_files[0]
            with open(json_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
            
            # Add student name (directory name) to data
            data['naam_leerling'] = directory
            
            # Add to all data
            all_student_data.append(data)
        else:
            print(f"Geen JSON-bestand gevonden in directory: {directory}")
    
    if all_student_data:
        # Create DataFrame
        df = pd.DataFrame(all_student_data)
        
        # Reorder columns to put 'naam_leerling' first
        cols = ['naam_leerling'] + [col for col in df.columns if col != 'naam_leerling']
        df = df[cols]
        
        # Write to Excel file
        df.to_excel('samenvatting_leerlingen.xlsx', index=False)
        print(f'Excel-bestand samenvatting_leerlingen.xlsx is aangemaakt met data van {len(all_student_data)} leerlingen.')
    else:
        print('Geen JSON-bestanden gevonden in directories.')

if __name__ == "__main__":
    convert_json_to_excel()