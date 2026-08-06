import os
import sys
import codecs

def fix_mojibake(file_path):
    """
    Fix double-encoded UTF-8. 
    The encoding chain was: correct UTF-8 -> misread as CP1252 -> saved as UTF-8.
    To reverse: read as UTF-8 -> encode as CP1252 (to get original bytes) -> decode as UTF-8.
    """
    with open(file_path, 'rb') as f:
        raw = f.read()
    
    text = raw.decode('utf-8')
    
    # Try CP1252 decode chain
    try:
        fixed = text.encode('cp1252').decode('utf-8')
    except (UnicodeEncodeError, UnicodeDecodeError):
        # Handle characters that exist in the text but aren't in CP1252
        # Process character by character
        result_bytes = bytearray()
        i = 0
        while i < len(text):
            ch = text[i]
            cp = ord(ch)
            if cp < 256:
                try:
                    result_bytes.extend(ch.encode('cp1252'))
                except UnicodeEncodeError:
                    result_bytes.extend(ch.encode('utf-8'))
            else:
                result_bytes.extend(ch.encode('utf-8'))
            i += 1
        
        try:
            fixed = result_bytes.decode('utf-8')
        except UnicodeDecodeError:
            fixed = result_bytes.decode('utf-8', errors='replace')
    
    return fixed

def has_mojibake_patterns(text):
    patterns = [
        'Ã¡Â»', 'ÃƒÂ', 'Ã„Â', 'Ã¡ÂºÂ',
        'Ã†Â', 'Ã…Â', 'Ã„â€', 'Ã„Æ'',
    ]
    return any(p in text for p in patterns)

def has_vietnamese(text):
    viet = set('àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ')
    viet.update(c.upper() for c in viet)
    return any(c in viet for c in text)

def find_files(directory):
    affected = []
    for root, dirs, files in os.walk(directory):
        dirs[:] = [d for d in dirs if d not in ('node_modules', '.git', 'dist', '.next', 'build')]
        for f in files:
            if f.endswith(('.jsx', '.js', '.tsx', '.ts', '.css')):
                fp = os.path.join(root, f)
                try:
                    with open(fp, 'r', encoding='utf-8') as fh:
                        content = fh.read()
                    if has_mojibake_patterns(content):
                        affected.append(fp)
                except:
                    pass
    return affected

if __name__ == '__main__':
    src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
    
    sys.stdout.reconfigure(encoding='utf-8')
    
    print(f'Scanning: {src}')
    files = find_files(src)
    print(f'Found {len(files)} file(s) with mojibake')
    
    for fp in files:
        rel = os.path.relpath(fp)
        print(f'\nProcessing: {rel}')
        
        # Backup
        bak = fp + '.bak_final'
        with open(fp, 'rb') as s:
            with open(bak, 'wb') as d:
                d.write(s.read())
        
        fixed = fix_mojibake(fp)
        
        viet = has_vietnamese(fixed)
        bad = has_mojibake_patterns(fixed)
        
        print(f'  Vietnamese chars present: {viet}')
        print(f'  Mojibake still present: {bad}')
        
        if viet and not bad:
            with open(fp, 'w', encoding='utf-8', newline='') as f:
                f.write(fixed)
            print(f'  -> FIXED OK')
            # Print sample
            for i, line in enumerate(fixed.split('\n'), 1):
                if has_vietnamese(line):
                    sample = line.strip()[:120]
                    print(f'  Sample line {i}: {sample}')
                    break
        elif viet and bad:
            # Partially fixed, try another round
            print('  Trying second decode pass...')
            try:
                fixed2 = fixed.encode('cp1252').decode('utf-8')
                viet2 = has_vietnamese(fixed2)
                bad2 = has_mojibake_patterns(fixed2)
                print(f'  After 2nd pass: viet={viet2}, bad={bad2}')
                if viet2 and not bad2:
                    with open(fp, 'w', encoding='utf-8', newline='') as f:
                        f.write(fixed2)
                    print(f'  -> FIXED OK (2 passes)')
                else:
                    with open(fp, 'w', encoding='utf-8', newline='') as f:
                        f.write(fixed)
                    print(f'  -> Partially fixed (1 pass applied)')
            except:
                with open(fp, 'w', encoding='utf-8', newline='') as f:
                    f.write(fixed)
                print(f'  -> Partially fixed (2nd pass failed)')
        else:
            print(f'  -> FAILED, restoring backup')
            with open(bak, 'rb') as s:
                with open(fp, 'wb') as d:
                    d.write(s.read())
    
    print('\nAll done!')
