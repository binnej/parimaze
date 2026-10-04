import json
import base64
import hashlib
import os
from datetime import datetime

def fix_setup():
    working_dir = os.getcwd()
    template_path = os.path.join(working_dir, 'doolhof-level-7.json')
    hash_salt = 'doolhof-v2'

    if not os.path.exists(template_path):
        print(f"Fout: {template_path} niet gevonden.")
        return

    with open(template_path, 'r', encoding='utf-8') as f:
        template = json.load(f)

    # De originele data decoderen
    original_data_b64 = template['data']
    decoded_data = json.loads(base64.b64decode(original_data_b64).decode('utf-8'))

    # Zoek student mappen
    for entry in os.scandir(working_dir):
        if entry.is_dir() and not entry.name.startswith('.'):
            student_dir = entry.path
            target_file = os.path.join(student_dir, 'data.json')
            
            print(f"Bezig met: {entry.name} -> {target_file}")

            # Maak een kopie van de data en pas deze aan
            new_data = decoded_data.copy()
            new_data['levelNaam'] = f"Level 7 - {entry.name}"
            new_data['tijdstip'] = datetime.now().isoformat()

            # Encodeer opnieuw
            new_data_json = json.dumps(new_data, ensure_ascii=False)
            new_data_b64 = base64.b64encode(new_data_json.encode('utf-8')).decode('utf-8')

            # Bereken nieuwe hash
            new_hash = hashlib.sha256((hash_salt + new_data_b64).encode('utf-8')).hexdigest()

            # Maak het nieuwe bestand object
            new_file_content = template.copy()
            new_file_content['data'] = new_data_b64
            new_file_content['hash'] = new_hash

            with open(target_file, 'w', encoding='utf-8') as f:
                json.dump(new_file_content, f, indent=2, ensure_ascii=False)

    print("Klaar! Alle studenten-data is hersteld en uniek gemaakt.")

if __name__ == "__main__":
    fix_setup()
