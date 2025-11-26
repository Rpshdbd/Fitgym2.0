const mysql = require('mysql2');

console.log('🔌 Testando conexão MySQL...');

const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    port: 3306
});

connection.connect((err) => {
    if (err) {
        console.error('❌ ERRO na conexão:', err.message);
        console.log('💡 Possíveis soluções:');
        console.log('   1. Senha do root pode não ser vazia');
        console.log('   2. Tentar com senha "root"');
        console.log('   3. Verificar se o usuário root tem acesso');
    } else {
        console.log('✅ Conectado ao MySQL!');
        
        // Testar criar e usar o banco
        connection.query('CREATE DATABASE IF NOT EXISTS fitgym', (err) => {
            if (err) {
                console.error('❌ Erro criar banco:', err.message);
            } else {
                console.log('✅ Banco fitgym criado/verificado');
                
                connection.query('USE fitgym', (err) => {
                    if (err) {
                        console.error('❌ Erro usar banco:', err.message);
                    } else {
                        console.log('✅ Usando banco fitgym');
                        
                        // Testar criar tabela
                        connection.query(`
                            CREATE TABLE IF NOT EXISTS gestores (
                                id INT AUTO_INCREMENT PRIMARY KEY,
                                nome VARCHAR(100),
                                email VARCHAR(100),
                                senha VARCHAR(255)
                            )
                        `, (err) => {
                            if (err) {
                                console.error('❌ Erro criar tabela:', err.message);
                            } else {
                                console.log('✅ Tabela gestores criada');
                                console.log('🎉 Tudo funcionando!');
                            }
                            connection.end();
                        });
                    }
                });
            }
        });
    }
});