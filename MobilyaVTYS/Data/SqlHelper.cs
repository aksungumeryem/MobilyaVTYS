using System.Data;
using System.Diagnostics;
using Microsoft.Data.SqlClient;

namespace MobilyaVTYS.Data;

public class SqlHelper
{
    private readonly string _connectionString;

    public SqlHelper(IConfiguration configuration)
    {
        _connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("DefaultConnection yapılandırması bulunamadı.");
    }

    public SqlConnection CreateConnection() => new SqlConnection(_connectionString);

    public async Task<List<Dictionary<string, object?>>> QueryAsync(string sql, params SqlParameter[] parameters)
    {
        using var conn = CreateConnection();
        await conn.OpenAsync();
        using var cmd = new SqlCommand(sql, conn);
        if (parameters.Length > 0)
            cmd.Parameters.AddRange(parameters);

        using var reader = await cmd.ExecuteReaderAsync();
        return await ReadRowsAsync(reader);
    }

    public async Task<(List<string> Columns, List<Dictionary<string, object?>> Rows, double ElapsedMs)> QueryWithMetaAsync(
        string sql, params SqlParameter[] parameters)
    {
        var sw = Stopwatch.StartNew();
        using var conn = CreateConnection();
        await conn.OpenAsync();
        using var cmd = new SqlCommand(sql, conn);
        if (parameters.Length > 0)
            cmd.Parameters.AddRange(parameters);

        using var reader = await cmd.ExecuteReaderAsync();
        var columns = new List<string>();
        for (int i = 0; i < reader.FieldCount; i++)
            columns.Add(reader.GetName(i));

        var rows = await ReadRowsAsync(reader);
        sw.Stop();
        return (columns, rows, Math.Round(sw.Elapsed.TotalMilliseconds, 2));
    }

    public async Task<int> ExecuteAsync(string sql, params SqlParameter[] parameters)
    {
        using var conn = CreateConnection();
        await conn.OpenAsync();
        using var cmd = new SqlCommand(sql, conn);
        if (parameters.Length > 0)
            cmd.Parameters.AddRange(parameters);

        return await cmd.ExecuteNonQueryAsync();
    }

    public async Task<object?> ExecuteScalarAsync(string sql, params SqlParameter[] parameters)
    {
        using var conn = CreateConnection();
        await conn.OpenAsync();
        using var cmd = new SqlCommand(sql, conn);
        if (parameters.Length > 0)
            cmd.Parameters.AddRange(parameters);

        var result = await cmd.ExecuteScalarAsync();
        return result == DBNull.Value ? null : result;
    }

    public async Task<List<Dictionary<string, object?>>> ExecuteStoredProcQueryAsync(
        string procName, params SqlParameter[] parameters)
    {
        using var conn = CreateConnection();
        await conn.OpenAsync();
        using var cmd = new SqlCommand(procName, conn)
        {
            CommandType = CommandType.StoredProcedure
        };
        if (parameters.Length > 0)
            cmd.Parameters.AddRange(parameters);

        using var reader = await cmd.ExecuteReaderAsync();
        return await ReadRowsAsync(reader);
    }

    public async Task<decimal> HesaplaOzelOlcuFiyatiAsync(
        int urunId, int malzemeId, decimal en, decimal boy, decimal? derinlik)
    {
        using var conn = CreateConnection();
        await conn.OpenAsync();
        using var cmd = new SqlCommand("dbo.sp_OzelOlcuBirimFiyatHesapla", conn)
        {
            CommandType = CommandType.StoredProcedure
        };
        cmd.Parameters.AddWithValue("@UrunID", urunId);
        cmd.Parameters.AddWithValue("@MalzemeID", malzemeId);
        cmd.Parameters.AddWithValue("@OzelEn", en);
        cmd.Parameters.AddWithValue("@OzelBoy", boy);
        cmd.Parameters.AddWithValue("@OzelDerinlik", (object?)derinlik ?? DBNull.Value);

        var outParam = new SqlParameter("@HesaplananFiyat", SqlDbType.Decimal)
        {
            Precision = 10,
            Scale = 2,
            Direction = ParameterDirection.Output
        };
        cmd.Parameters.Add(outParam);

        await cmd.ExecuteNonQueryAsync();
        return outParam.Value == DBNull.Value ? 0m : Convert.ToDecimal(outParam.Value);
    }

    private static async Task<List<Dictionary<string, object?>>> ReadRowsAsync(SqlDataReader reader)
    {
        var list = new List<Dictionary<string, object?>>();
        while (await reader.ReadAsync())
        {
            var row = new Dictionary<string, object?>();
            for (int i = 0; i < reader.FieldCount; i++)
            {
                var val = reader.GetValue(i);
                row[reader.GetName(i)] = val == DBNull.Value ? null : val;
            }
            list.Add(row);
        }
        return list;
    }
}
