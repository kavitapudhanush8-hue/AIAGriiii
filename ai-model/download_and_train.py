import os
import shutil
import sys

def main():
    print("Installing kagglehub if not present...")
    os.system(f"{sys.executable} -m pip install kagglehub")
    
    import kagglehub
    
    import time
    
    print("\n--- Downloading Leaf Disease Dataset (Combination) ---")
    print("This dataset is approximately 800MB. Please be patient...")
    
    max_retries = 20
    download_path = None
    for attempt in range(max_retries):
        try:
            # Download the dataset
            download_path = kagglehub.dataset_download('asheniranga/leaf-disease-dataset-combination')
            print(f"Downloaded successfully to: {download_path}")
            break
        except Exception as e:
            print(f"Attempt {attempt+1}/{max_retries} failed to download dataset: {e}")
            if attempt < max_retries - 1:
                print("Retrying in 5 seconds...")
                time.sleep(5)
            else:
                print("Max retries reached. Exiting.")
                return

    # Define target dataset directory
    target_dataset_dir = os.path.join(os.path.dirname(__file__), "dataset")
    
    # We want to merge the downloaded data into our ai-model/dataset/ directory
    # Kaggle datasets often have internal folders (like train, test, val). 
    # For flow_from_directory, all images should be in their respective class folders inside 'dataset/'
    
    print("\n--- Processing and Moving Dataset ---")
    os.makedirs(target_dataset_dir, exist_ok=True)
    
    # The dataset contains 'train', 'test', 'validation' folders. We can combine them or just use train.
    # We will combine them into the main target_dataset_dir for training
    folders_to_check = ['train', 'test', 'validation', 'val']
    
    found_images = False
    for root, dirs, files in os.walk(download_path):
        for d in dirs:
            # If the current directory is a class name (e.g. Rice - Leaf Smut, Cassava_Mosaic_Disease)
            # and it is inside 'train' or 'test' or 'validation'
            parent_dir = os.path.basename(root).lower()
            if parent_dir in ['train', 'test', 'validation', 'val'] or not dirs:
                # This is likely a class directory
                class_dir_path = os.path.join(root, d)
                target_class_dir = os.path.join(target_dataset_dir, d.replace("_", " "))
                os.makedirs(target_class_dir, exist_ok=True)
                
                # Move all files
                for file in os.listdir(class_dir_path):
                    if file.lower().endswith(('.png', '.jpg', '.jpeg')):
                        src = os.path.join(class_dir_path, file)
                        dst = os.path.join(target_class_dir, file)
                        if not os.path.exists(dst):
                            shutil.copy2(src, dst)
                            found_images = True

    if found_images:
        print("Dataset successfully extracted and merged into 'ai-model/dataset/'!")
    else:
        # Fallback: if it wasn't split by train/test, just copy all bottom-level folders
        for root, dirs, files in os.walk(download_path):
            if not dirs and files:  # Bottom level directory containing files (class folder)
                class_name = os.path.basename(root).replace("_", " ")
                target_class_dir = os.path.join(target_dataset_dir, class_name)
                os.makedirs(target_class_dir, exist_ok=True)
                for file in files:
                    if file.lower().endswith(('.png', '.jpg', '.jpeg')):
                        src = os.path.join(root, file)
                        dst = os.path.join(target_class_dir, file)
                        if not os.path.exists(dst):
                            shutil.copy2(src, dst)
        print("Dataset successfully extracted into 'ai-model/dataset/'!")

    print("\n--- Starting Model Training ---")
    # Now run train.py
    os.system(f"{sys.executable} train.py")

if __name__ == "__main__":
    main()
