// Backup Service - Data backup aur restore
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');

class BackupService {
  constructor(db) {
    this.db = db;
  }

  // Backup banao
  async createBackup(backupPath) {
    try {
      // Backup folder structure
      const backupFolder = path.join(backupPath, `backup_${moment().format('YYYY-MM-DD_HH-mm-ss')}`);
      
      if (!fs.existsSync(backupFolder)) {
        fs.mkdirSync(backupFolder, { recursive: true });
      }

      // Database file copy karo
      const dbPath = this.db.dbPath;
      const backupDbPath = path.join(backupFolder, 'business.db');
      fs.copyFileSync(dbPath, backupDbPath);

      // Metadata file banao
      const metadata = {
        backup_date: new Date().toISOString(),
        backup_version: '1.0.0',
        database_size: fs.statSync(backupDbPath).size
      };

      fs.writeFileSync(
        path.join(backupFolder, 'metadata.json'),
        JSON.stringify(metadata, null, 2)
      );

      console.log(`✓ Backup created at: ${backupFolder}`);
      return {
        success: true,
        backupPath: backupFolder,
        backupDate: metadata.backup_date
      };
    } catch (error) {
      console.error('Error creating backup:', error);
      throw error;
    }
  }

  // Restore karo
  async restoreBackup(backupPath) {
    try {
      const backupDbPath = path.join(backupPath, 'business.db');

      if (!fs.existsSync(backupDbPath)) {
        throw new Error('Backup database file nahi mili');
      }

      // Current database ko backup karo (safety)
      const safetyBackupPath = this.db.dbPath + '.backup';
      fs.copyFileSync(this.db.dbPath, safetyBackupPath);

      // Restore database
      fs.copyFileSync(backupDbPath, this.db.dbPath);

      console.log(`✓ Database restored from: ${backupPath}`);
      return { success: true };
    } catch (error) {
      console.error('Error restoring backup:', error);
      throw error;
    }
  }

  // List all backups
  async listBackups(backupDirectory) {
    try {
      if (!fs.existsSync(backupDirectory)) {
        return [];
      }

      const backups = fs.readdirSync(backupDirectory)
        .filter(file => file.startsWith('backup_'))
        .map(folder => {
          const folderPath = path.join(backupDirectory, folder);
          const metadataPath = path.join(folderPath, 'metadata.json');
          
          let metadata = {};
          if (fs.existsSync(metadataPath)) {
            metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));
          }

          return {
            folder,
            path: folderPath,
            ...metadata
          };
        })
        .sort((a, b) => new Date(b.backup_date) - new Date(a.backup_date));

      return backups;
    } catch (error) {
      console.error('Error listing backups:', error);
      return [];
    }
  }

  // Delete old backups (keep last N)
  async cleanupOldBackups(backupDirectory, keepCount = 10) {
    try {
      const backups = await this.listBackups(backupDirectory);

      if (backups.length > keepCount) {
        const toDelete = backups.slice(keepCount);
        
        for (const backup of toDelete) {
          fs.rmSync(backup.path, { recursive: true });
          console.log(`Deleted old backup: ${backup.folder}`);
        }
      }

      return { success: true, deletedCount: Math.max(0, backups.length - keepCount) };
    } catch (error) {
      console.error('Error cleaning up backups:', error);
      throw error;
    }
  }
}

module.exports = BackupService;
